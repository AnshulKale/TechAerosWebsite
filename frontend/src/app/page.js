// This can be a Server Component since it's mostly for display
async function getFeaturedProducts() {
  // TODO: Fetch your products from your backend API
  // const res = await fetch('http://localhost:5000/api/products?featured=true');
  // const data = await res.json();
  // return data;
  return [
    { id: 1, name: 'Featured Model A' },
    { id: 2, name: 'Featured Script B' },
  ];
}

export default async function HomePage() {
  const featuredProducts = await getFeaturedProducts();

  return (
    <div>
      <h1>Welcome to the Store</h1>
      <p>The best place for high-quality assets.</p>

      <h2>Featured Products</h2>
      <div>
        {/* You would map over your product data here and render a ProductCard component */}
        {featuredProducts.map(product => (
          <div key={product.id} style={{ border: '1px solid #ccc', padding: '1rem', margin: '1rem' }}>
            <h3>{product.name}</h3>
          </div>
        ))}
      </div>
    </div>
  );
}