namespace FashionShopAPI.DTOs;

public record VariantCreateDto(string? Size, string? Color, int StockQuantity, string? SKU);
public record VariantResponseDto(int Id, string? Size, string? Color, int StockQuantity, string? SKU);

public record ProductCreateDto(string Name, string? Description, decimal Price, int CategoryId, string AdditionalAttributesJson, List<VariantCreateDto>? Variants);
public record ProductUpdateDto(int Id, string Name, string? Description, decimal Price, int CategoryId, string AdditionalAttributesJson, byte[] RowVersion);
public record ProductResponseDto(int Id, string Name, string? Description, decimal Price, int CategoryId, string AdditionalAttributesJson, List<VariantResponseDto>? Variants = null, List<string>? ImageUrls = null);

public record PagedResult<T>(IEnumerable<T> Items, int TotalCount, int Offset, int Limit);
