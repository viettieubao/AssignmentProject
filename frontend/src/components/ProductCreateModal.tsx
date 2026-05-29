import React, { useState, useEffect } from 'react';
import { API_BASE } from '../types';
import type { Category } from '../types';

interface ProductCreateModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function ProductCreateModal({ onClose, onSuccess }: ProductCreateModalProps) {
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState(0);
  const [editDesc, setEditDesc] = useState('');
  const [categoryId, setCategoryId] = useState<number>(0);
  
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    fetch(`${API_BASE}/api/categories`)
      .then(res => res.json())
      .then(data => {
        setCategories(data);
        if (data.length > 0) {
          setCategoryId(data[0].id);
        }
      })
      .catch(err => console.error(err));
  }, []);

  const handleCreateProduct = async () => {
    if (categoryId === 0) {
      alert("Vui lòng chọn hoặc tạo mới danh mục sản phẩm trước!");
      return;
    }

    const newProd = {
      name: editName,
      price: editPrice,
      description: editDesc,
      categoryId: categoryId,
      additionalAttributesJson: "{}"
    };
    
    const res = await fetch(`${API_BASE}/api/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newProd)
    });
    if (res.ok) {
      onSuccess();
    }
  };

  const handleCreateNewCategory = async () => {
    const name = prompt('Nhập tên danh mục mới:');
    if (name) {
      const res = await fetch(`${API_BASE}/api/categories`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description: '' })
      });
      if (res.ok) {
        const newCat = await res.json();
        setCategories([...categories, newCat]);
        setCategoryId(newCat.id);
      }
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '500px', padding: '2rem' }} onClick={e => e.stopPropagation()}>
        <button className="modal-close" style={{ top: '1rem', right: '1rem' }} onClick={onClose}>&times;</button>
        <h2 style={{ marginBottom: '1.5rem' }}>Thêm Sản Phẩm Mới</h2>
        
        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Tên sản phẩm</label>
        <input placeholder="Tên sản phẩm" value={editName} onChange={e => setEditName(e.target.value)} />
        
        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Giá</label>
        <input type="number" placeholder="Giá" value={editPrice} onChange={e => setEditPrice(Number(e.target.value))} />
        
        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Danh mục</label>
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
          <select 
            value={categoryId} 
            onChange={e => setCategoryId(Number(e.target.value))} 
            style={{ flex: 1, padding: '0.75rem', borderRadius: '0.75rem', border: '1px solid var(--glass-border)', outline: 'none' }}
          >
            {categories.length === 0 && <option value={0}>-- Chưa có danh mục --</option>}
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button className="outline" onClick={handleCreateNewCategory}>+ Tạo</button>
        </div>

        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>Mô tả sản phẩm</label>
        <textarea placeholder="Mô tả sản phẩm" rows={4} value={editDesc} onChange={e => setEditDesc(e.target.value)} />
        
        <button onClick={handleCreateProduct} style={{ width: '100%', marginTop: '1rem' }}>Tạo Sản Phẩm</button>
      </div>
    </div>
  );
}
