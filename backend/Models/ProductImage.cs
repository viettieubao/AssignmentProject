namespace FashionShopAPI.Models;

public class ProductImage
{
    public int Id { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public string FilePath { get; set; } = string.Empty;
    public bool IsPrimary { get; set; }
}
