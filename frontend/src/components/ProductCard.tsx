import React from 'react';
import type { Product } from '../types';
import { API_BASE } from '../types';

interface ProductCardProps {
  product: Product;
  onClick: (product: Product) => void;
}

export default function ProductCard({ product, onClick }: ProductCardProps) {
  const imageUrl = product.imageUrls && product.imageUrls.length > 0 ? `${API_BASE}${product.imageUrls[0]}` : `${API_BASE}/images/default_product.png`;

  return (
    <div className="product-card" onClick={() => onClick(product)}>
      <img src={imageUrl} alt={product.name} className="product-card-image" />
      <div className="product-card-content">
        <h3 className="product-title">{product.name}</h3>
        <div className="product-price">${product.price.toLocaleString()}</div>
        <div className="product-meta">
          <span>View Details &rarr;</span>
        </div>
      </div>
    </div>
  );
}
