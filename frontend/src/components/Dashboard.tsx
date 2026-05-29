import React, { useState, useEffect } from 'react';
import type { Product, Category } from '../types';
import { API_BASE } from '../types';
import ProductCard from './ProductCard';
import ProductCreateModal from './ProductCreateModal';
import ProductDetailModal from './ProductDetailModal';

export default function Dashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Sidebar & Pagination States
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const limit = 12;

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, selectedCategoryId]);

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/categories`);
      if (response.ok) {
        const data = await response.json();
        setCategories(data);
      }
    } catch (error) {
      console.error('Failed to fetch categories', error);
    }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const offset = (currentPage - 1) * limit;
      let url = `${API_BASE}/api/products?limit=${limit}&offset=${offset}`;
      if (selectedCategoryId !== null) {
        url += `&categoryId=${selectedCategoryId}`;
      }
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setProducts(data.items || []);
        setTotalCount(data.totalCount || 0);
      }
    } catch (error) {
      console.error('Failed to fetch products', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCardClick = (product: Product) => {
    setSelectedProductId(product.id);
  };

  const totalPages = Math.ceil(totalCount / limit) || 1;

  return (
    <div>
      <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '3rem', fontWeight: 800, letterSpacing: '-0.05em' }}>Fashion Collection</h1>
          <p style={{ color: 'var(--text-muted)' }}>Minimalist Milky White Edition</p>
        </div>
        <button onClick={() => setShowCreateModal(true)}>
          + Thêm Sản Phẩm Mới
        </button>
      </header>

      <div className="dashboard-layout">
        {/* Sidebar */}
        <aside className="sidebar">
          <h3>Danh mục sản phẩm</h3>
          <ul className="sidebar-menu">
            <li 
              className={`sidebar-item ${selectedCategoryId === null ? 'active' : ''}`}
              onClick={() => { setSelectedCategoryId(null); setCurrentPage(1); }}
            >
              Tất cả sản phẩm
            </li>
            {categories.map(cat => (
              <li 
                key={cat.id} 
                className={`sidebar-item ${selectedCategoryId === cat.id ? 'active' : ''}`}
                onClick={() => { setSelectedCategoryId(cat.id); setCurrentPage(1); }}
              >
                {cat.name}
              </li>
            ))}
          </ul>
        </aside>

        {/* Main Content */}
        <main className="main-content">
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '10vh' }}><h2>Loading...</h2></div>
          ) : (
            <>
              {products.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                  Không có sản phẩm nào trong danh mục này.
                </div>
              ) : (
                <div className="product-grid" style={{ marginTop: 0 }}>
                  {products.map(product => (
                    <ProductCard key={product.id} product={product} onClick={handleCardClick} />
                  ))}
                </div>
              )}
              
              {/* Pagination Controls */}
              {totalCount > limit && (
                <div className="pagination">
                  <button 
                    className="page-button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  >
                    &laquo; Prev
                  </button>
                  
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                    <button 
                      key={page}
                      className={`page-button ${currentPage === page ? 'active' : ''}`}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </button>
                  ))}

                  <button 
                    className="page-button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  >
                    Next &raquo;
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <ProductCreateModal 
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            fetchCategories(); // Reload categories in case a new one was added
            fetchProducts(); // Reload products
          }}
        />
      )}

      {/* Detail & Edit Modal */}
      {selectedProductId !== null && (
        <ProductDetailModal
          productId={selectedProductId}
          onClose={() => {
            setSelectedProductId(null);
            fetchProducts();
          }}
        />
      )}
    </div>
  );
}
