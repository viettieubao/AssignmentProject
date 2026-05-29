using FashionShopAPI.Data;
using FashionShopAPI.DTOs;
using FashionShopAPI.Models;
using FashionShopAPI.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FashionShopAPI.Controllers;


[Route("api/[controller]")]
[ApiController]
public class ProductsController : ControllerBase
{
    private readonly FashionDbContext _context;
    private readonly ICacheService _cacheService;
    private const string ProductListCacheKey = "ProductsList";
    private const string ProductDetailCacheKeyPrefix = "Product_";

    public ProductsController(FashionDbContext context, ICacheService cacheService)
    {
        _context = context;
        _cacheService = cacheService;
    }

    private async Task<int> GetProductsListCacheVersionAsync()
    {
        var version = await _cacheService.GetAsync<int?>("ProductsList_Version");
        if (version == null || version == 0)
        {
            version = 1;
            await _cacheService.SetAsync("ProductsList_Version", version.Value);
        }
        return version.Value;
    }

    private async Task InvalidateProductsListCacheAsync()
    {
        var version = await GetProductsListCacheVersionAsync();
        await _cacheService.SetAsync("ProductsList_Version", version + 1);
    }

    [HttpGet]
    public async Task<ActionResult<PagedResult<ProductResponseDto>>> GetProducts([FromQuery] int offset = 0, [FromQuery] int limit = 10, [FromQuery] int? categoryId = null)
    {
        if (limit > 100) limit = 100;
        if (limit < 1) limit = 10;
        if (offset < 0) offset = 0;

        var cacheVersion = await GetProductsListCacheVersionAsync();
        var cacheKey = $"{ProductListCacheKey}_v{cacheVersion}_{categoryId ?? 0}_{offset}_{limit}";
        
        var cachedResult = await _cacheService.GetAsync<PagedResult<ProductResponseDto>>(cacheKey);
        if (cachedResult != null)
        {
            return Ok(cachedResult);
        }

        var query = _context.Products.AsQueryable();
        if (categoryId.HasValue)
        {
            query = query.Where(p => p.CategoryId == categoryId.Value);
        }

        var totalCount = await query.CountAsync();

        var products = await query
            .OrderBy(p => p.Id)
            .Skip(offset)
            .Take(limit)
            .Select(p => new ProductResponseDto(
                p.Id, p.Name, p.Description, p.Price, p.CategoryId, p.AdditionalAttributesJson, null, p.Images.Select(i => i.FilePath).ToList()))
            .ToListAsync();

        var result = new PagedResult<ProductResponseDto>(products, totalCount, offset, limit);

        await _cacheService.SetAsync(cacheKey, result, TimeSpan.FromMinutes(5));

        return Ok(result);
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<ProductResponseDto>> GetProduct(int id)
    {
        var cacheKey = $"{ProductDetailCacheKeyPrefix}{id}";
        
        // Anti-Cache Penetration: Check cache first
        // Note: Using a wrapper or string to differentiate NULL object vs Cache Miss.
        // If we strictly check for existence, we might need an explicit flag, but let's assume we cached a string "NOT_FOUND" for missing items.
        var cachedStr = await _cacheService.GetAsync<string>(cacheKey);
        if (cachedStr == "NOT_FOUND")
        {
            return NotFound();
        }

        var cachedProduct = await _cacheService.GetAsync<ProductResponseDto>(cacheKey);
        if (cachedProduct != null)
        {
            return Ok(cachedProduct);
        }

        var product = await _context.Products
            .Include(p => p.Variants)
            .Include(p => p.Images)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (product == null)
        {
            // Cache the NOT_FOUND state with a short TTL
            await _cacheService.SetAsync(cacheKey, "NOT_FOUND", absoluteExpiration: TimeSpan.FromSeconds(30));
            return NotFound();
        }

        var variantDtos = product.Variants.Select(v => new VariantResponseDto(v.Id, v.Size, v.Color, v.StockQuantity, v.SKU)).ToList();
        var imageUrls = product.Images.Select(i => i.FilePath).ToList();
        var response = new ProductResponseDto(product.Id, product.Name, product.Description, product.Price, product.CategoryId, product.AdditionalAttributesJson, variantDtos, imageUrls);

        await _cacheService.SetAsync(cacheKey, response, absoluteExpiration: TimeSpan.FromMinutes(10));

        return Ok(response);
    }

    [HttpPost]
    public async Task<ActionResult<ProductResponseDto>> CreateProduct(ProductCreateDto dto)
    {
        using var transaction = await _context.Database.BeginTransactionAsync();
        try
        {
            var product = new Product
            {
                Name = dto.Name,
                Description = dto.Description,
                Price = dto.Price,
                CategoryId = dto.CategoryId,
                AdditionalAttributesJson = dto.AdditionalAttributesJson
            };

            _context.Products.Add(product);
            await _context.SaveChangesAsync();

            if (dto.Variants != null && dto.Variants.Any())
            {
                var variants = dto.Variants.Select(v => new ProductVariant
                {
                    ProductId = product.Id,
                    Size = v.Size,
                    Color = v.Color,
                    StockQuantity = v.StockQuantity,
                    SKU = v.SKU
                }).ToList();

                _context.ProductVariants.AddRange(variants);
                await _context.SaveChangesAsync();
            }

            await transaction.CommitAsync();
            await InvalidateProductsListCacheAsync();

            return CreatedAtAction(nameof(GetProduct), new { id = product.Id }, null);
        }
        catch (Exception)
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateProduct(int id, ProductUpdateDto dto)
    {
        if (id != dto.Id)
        {
            return BadRequest("ID mismatch.");
        }

        var product = await _context.Products.FindAsync(id);
        if (product == null)
        {
            return NotFound();
        }

        _context.Entry(product).Property("RowVersion").OriginalValue = dto.RowVersion;

        product.Name = dto.Name;
        product.Description = dto.Description;
        product.Price = dto.Price;
        product.CategoryId = dto.CategoryId;
        product.AdditionalAttributesJson = dto.AdditionalAttributesJson;

        try
        {
            await _context.SaveChangesAsync();
            await _cacheService.RemoveAsync($"{ProductDetailCacheKeyPrefix}{id}");
            await InvalidateProductsListCacheAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            if (!ProductExists(id))
            {
                return NotFound();
            }
            else
            {
                return Conflict("The product was updated by another user. Please refresh and try again.");
            }
        }

        return NoContent();
    }

    [HttpPost("{id}/variants")]
    public async Task<IActionResult> AddVariant(int id, VariantCreateDto dto)
    {
        var product = await _context.Products.FindAsync(id);
        if (product == null) return NotFound();

        var variant = new ProductVariant
        {
            ProductId = id,
            Size = dto.Size,
            Color = dto.Color,
            StockQuantity = 0,
            SKU = dto.SKU
        };
        _context.ProductVariants.Add(variant);
        await _context.SaveChangesAsync();
        await _cacheService.RemoveAsync($"{ProductDetailCacheKeyPrefix}{id}");
        return Ok(new VariantResponseDto(variant.Id, variant.Size, variant.Color, variant.StockQuantity, variant.SKU));
    }

    [HttpPut("{id}/variants/{variantId}/stock")]
    public async Task<IActionResult> UpdateVariantStock(int id, int variantId, [FromBody] int newStock)
    {
        var variant = await _context.ProductVariants.FirstOrDefaultAsync(v => v.Id == variantId && v.ProductId == id);
        if (variant == null) return NotFound();

        variant.StockQuantity = newStock;
        await _context.SaveChangesAsync();
        await _cacheService.RemoveAsync($"{ProductDetailCacheKeyPrefix}{id}");
        return Ok(new { message = "Stock updated", newStock = variant.StockQuantity });
    }

    [HttpPost("{id}/variants/{variantId}/reduce-stock")]
    public async Task<IActionResult> ReduceVariantStock(int id, int variantId, [FromBody] byte[] rowVersion)
    {
        var variant = await _context.ProductVariants.FirstOrDefaultAsync(v => v.Id == variantId && v.ProductId == id);
        if (variant == null)
        {
            return NotFound();
        }

        if (variant.StockQuantity <= 0)
        {
            return BadRequest("Item is out of stock.");
        }

        _context.Entry(variant).Property("RowVersion").OriginalValue = rowVersion;
        variant.StockQuantity -= 1;

        try
        {
            await _context.SaveChangesAsync();
            await _cacheService.RemoveAsync($"{ProductDetailCacheKeyPrefix}{id}");
            return Ok(new { message = "Stock reduced successfully.", newStock = variant.StockQuantity });
        }
        catch (DbUpdateConcurrencyException)
        {
            return Conflict("Another user has just purchased the last item or modified stock. Please try again.");
        }
    }

    [HttpPost("{id}/images")]
    public async Task<IActionResult> UploadImage(int id, IFormFile file)
    {
        var product = await _context.Products.FindAsync(id);
        if (product == null) return NotFound("Product not found.");

        if (file == null || file.Length == 0) return BadRequest("No file uploaded.");

        var folderName = Path.Combine("wwwroot", "images", "products", id.ToString());
        var pathToSave = Path.Combine(Directory.GetCurrentDirectory(), folderName);

        if (!Directory.Exists(pathToSave)) Directory.CreateDirectory(pathToSave);

        var fileName = Guid.NewGuid().ToString() + Path.GetExtension(file.FileName);
        var fullPath = Path.Combine(pathToSave, fileName);

        using (var stream = new FileStream(fullPath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        var dbPath = $"/images/products/{id}/{fileName}";

        var productImage = new ProductImage
        {
            ProductId = id,
            FilePath = dbPath,
            IsPrimary = !_context.ProductImages.Any(i => i.ProductId == id)
        };

        _context.ProductImages.Add(productImage);
        await _context.SaveChangesAsync();
        await _cacheService.RemoveAsync($"{ProductDetailCacheKeyPrefix}{id}");
        await InvalidateProductsListCacheAsync();

        return Ok(new { dbPath });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteProduct(int id)
    {
        var product = await _context.Products.FindAsync(id);
        if (product == null)
        {
            return NotFound();
        }

        _context.Products.Remove(product);
        await _context.SaveChangesAsync();
        
        await _cacheService.RemoveAsync($"{ProductDetailCacheKeyPrefix}{id}");
        await InvalidateProductsListCacheAsync();

        return NoContent();
    }

    private bool ProductExists(int id)
    {
        return _context.Products.Any(e => e.Id == id);
    }
}
