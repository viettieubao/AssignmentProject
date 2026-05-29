using System.ComponentModel.DataAnnotations;

namespace FashionShopAPI.Models;

public class ProductVariant
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public string? Size { get; set; }
    public string? Color { get; set; }
    public int StockQuantity { get; set; }
    public string? SKU { get; set; }

    public Product? Product { get; set; }

    // Optimistic Concurrency Token for Race Condition
    [Timestamp]
    public byte[]? RowVersion { get; set; }
}
