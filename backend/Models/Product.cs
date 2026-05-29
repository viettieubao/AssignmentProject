using System.ComponentModel.DataAnnotations;

namespace FashionShopAPI.Models;

public class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public decimal Price { get; set; }

    public int CategoryId { get; set; }
    public Category? Category { get; set; }

    public ICollection<ProductVariant> Variants { get; set; } = new List<ProductVariant>();
    public ICollection<ProductImage> Images { get; set; } = new List<ProductImage>();

    // Flexible JSON attributes (e.g. {"material": "cotton", "brand": "Gucci"})
    public string AdditionalAttributesJson { get; set; } = "{}";

    // Optimistic Concurrency Token
    [Timestamp]
    public byte[]? RowVersion { get; set; }
}
