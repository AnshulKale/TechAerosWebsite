'use client'; // This page needs state for filters, so it's a client component

import { useState, useEffect } from 'react';

export default function StorePage() {
  const [products, setProducts] = useState([]);
  const [filters, setFilters] = useState({ category: '', sortBy: 'recent' });

  // TODO: Fetch products based on filters from your backend
  useEffect(() => {
    console.log('Fetching products with filters:', filters);
    // api.get(`/products?category=${filters.category}&sortBy=${filters.sortBy}`).then(...)
    setProducts([
      { id: 1, name: 'Cool Asset 1' },
      { id: 2, name: 'Useful Script' },
      { id: 3, name: 'Amazing Animation' },
    ]);
  }, [filters]);

  return (
    <div style={{ display: 'flex' }}>
      <aside style={{ width: '200px', paddingRight: '2rem' }}>
        <h3>Filters</h3>
        {/* Add your filter UI here */}
        <div>
          <h4>Category</h4>
          {/* Radio buttons or select dropdown for categories */}
        </div>
        <div>
          <h4>Sort By</h4>
          {/* Select dropdown for sorting options */}
        </div>
      </aside>

      <main>
        <h1>All Products</h1>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
          {/* Map over and display products */}
          {products.map(product => (
            <div key={product.id} style={{ border: '1px solid #ccc', padding: '1rem' }}>
              <h3>{product.name}</h3>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}