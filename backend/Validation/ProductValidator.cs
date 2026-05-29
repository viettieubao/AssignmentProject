using System.Text.Json;
using FashionShopAPI.DTOs;
using FluentValidation;

namespace FashionShopAPI.Validation;

public class ProductCreateValidator : AbstractValidator<ProductCreateDto>
{
    public ProductCreateValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Price).GreaterThan(0).WithMessage("Price must be greater than 0.");
        RuleFor(x => x.CategoryId).GreaterThan(0).WithMessage("CategoryId is required.");
        RuleFor(x => x.AdditionalAttributesJson).Must(BeValidJson).WithMessage("AdditionalAttributesJson must be a valid JSON string.");
    }

    private bool BeValidJson(string json)
    {
        if (string.IsNullOrWhiteSpace(json)) return true;
        try
        {
            using var document = JsonDocument.Parse(json);
            return true;
        }
        catch (JsonException)
        {
            return false;
        }
    }
}

public class ProductUpdateValidator : AbstractValidator<ProductUpdateDto>
{
    public ProductUpdateValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Price).GreaterThan(0);
        RuleFor(x => x.CategoryId).GreaterThan(0);
        RuleFor(x => x.RowVersion).NotEmpty().WithMessage("Concurrency token (RowVersion) is required for updates.");
        RuleFor(x => x.AdditionalAttributesJson).Must(BeValidJson).WithMessage("AdditionalAttributesJson must be a valid JSON string.");
    }

    private bool BeValidJson(string json)
    {
        if (string.IsNullOrWhiteSpace(json)) return true;
        try
        {
            using var document = JsonDocument.Parse(json);
            return true;
        }
        catch (JsonException)
        {
            return false;
        }
    }
}
