import React, { useState, useEffect } from 'react';
import type { Product } from '../types';
import { API_BASE } from '../types';

interface ProductDetailModalProps {
  productId: number;
  onClose: () => void;
}

export default function ProductDetailModal({ productId, onClose }: ProductDetailModalProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState(0);
  const [editDesc, setEditDesc] = useState('');
  const [newColor, setNewColor] = useState('');

  useEffect(() => {
    fetchProductDetail();
  }, [productId]);

  const fetchProductDetail = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/products/${productId}`);
      if (response.ok) {
        const data = await response.json();
        setProduct(data);
        setEditName(data.name);
        setEditPrice(data.price);
        setEditDesc(data.description || '');
      }
    } catch (error) {
      console.error('Failed to fetch product details', error);
    }
  };

  const handleUpdateProduct = async () => {
    if (!product) return;
    const updatedProd = {
      id: product.id,
      name: editName,
      price: editPrice,
      description: editDesc,
      categoryId: product.categoryId,
      additionalAttributesJson: "{}",
      rowVersion: ""
    };
    
    const res = await fetch(`${API_BASE}/api/products/${product.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedProd)
    });
    if (res.ok) {
      fetchProductDetail();
      setIsEditing(false);
    }
  };

  const handleAddVariant = async () => {
    if (!product || !newColor) return;
    const res = await fetch(`${API_BASE}/api/products/${product.id}/variants`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        color: newColor,
        size: 'Standard',
        sku: 'SKU-' + Date.now()
      })
    });
    if (res.ok) {
      setNewColor('');
      fetchProductDetail();
    }
  };

  const handleUpdateStock = async (variantId: number, newStock: number) => {
    if (!product) return;
    const res = await fetch(`${API_BASE}/api/products/${product.id}/variants/${variantId}/stock`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newStock)
    });
    if (res.ok) {
      fetchProductDetail();
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!product || !e.target.files || e.target.files.length === 0) return;
    const formData = new FormData();
    formData.append('file', e.target.files[0]);

    const res = await fetch(`${API_BASE}/api/products/${product.id}/images`, {
      method: 'POST',
      body: formData
    });
    if (res.ok) {
      fetchProductDetail();
    }
  };

  if (!product) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header-actions">
          <button className="outline small" onClick={() => setIsEditing(!isEditing)}>
            {isEditing ? 'Cancel Edit' : 'Edit Product'}
          </button>
          <button className="modal-close" style={{ position: 'relative', top: 0, right: 0 }} onClick={onClose}>&times;</button>
        </div>
        
        <div className="modal-body">
          {/* Left: Images */}
          <div className="modal-image-gallery">
            <img 
              src={product.imageUrls && product.imageUrls.length > 0 ? `${API_BASE}${product.imageUrls[0]}` : `${API_BASE}/images/default_product.png`} 
              alt={product.name} 
              className="modal-main-image" 
            />
            {isEditing && (
              <div style={{ marginTop: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Upload Image</label>
                <input type="file" accept="image/*" onChange={handleImageUpload} style={{ padding: '0.5rem' }} />
              </div>
            )}
          </div>

          {/* Right: Info */}
          <div className="modal-info">
            {isEditing ? (
              <>
                <input value={editName} onChange={e => setEditName(e.target.value)} style={{ fontSize: '1.5rem', fontWeight: 'bold' }} />
                <input type="number" value={editPrice} onChange={e => setEditPrice(Number(e.target.value))} style={{ fontSize: '1.25rem' }} />
              </>
            ) : (
              <>
                <h2 className="modal-title">{product.name}</h2>
                <div className="modal-price">${product.price.toLocaleString()}</div>
              </>
            )}
            
            <div className="modal-section-title">Danh sách Màu Sắc</div>
            <div className="variant-list">
              {product.variants && product.variants.length > 0 ? (
                product.variants.map(v => (
                  <div key={v.id} className="variant-item">
                    <span><strong>{v.color}</strong></span>
                    <div className="stock-controls">
                      {isEditing ? (
                        <>
                          <input type="number" defaultValue={v.stockQuantity} onBlur={e => handleUpdateStock(v.id, Number(e.target.value))} />
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>pcs</span>
                        </>
                      ) : (
                        <span style={{ color: v.stockQuantity > 0 ? 'var(--accent)' : 'var(--danger)', fontWeight: 500 }}>
                          {v.stockQuantity > 0 ? `${v.stockQuantity} in stock` : 'Out of stock'}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>Chưa có màu sắc nào.</div>
              )}

              {isEditing && (
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', borderTop: '1px solid var(--glass-border)', paddingTop: '1rem' }}>
                  <input placeholder="Tên màu (vd: Đỏ)" value={newColor} onChange={e => setNewColor(e.target.value)} style={{ marginBottom: 0 }} />
                  <button onClick={handleAddVariant} className="small">Thêm</button>
                </div>
              )}
            </div>
            
            {/* Total Stock Summary */}
            {!isEditing && product.variants && product.variants.length > 0 && (
              <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--glass-border)' }}>
                Tổng Tồn Kho: <strong>{product.variants.reduce((sum, v) => sum + v.stockQuantity, 0)} sản phẩm</strong>
              </div>
            )}
          </div>
        </div>

        {/* Bottom: Description */}
        <div className="modal-description">
          <div className="modal-section-title">Mô tả sản phẩm</div>
          {isEditing ? (
            <textarea rows={5} value={editDesc} onChange={e => setEditDesc(e.target.value)} />
          ) : (
            <p>{product.description || 'Không có mô tả.'}</p>
          )}
          
          {isEditing && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button onClick={handleUpdateProduct}>Lưu Thay Đổi</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
