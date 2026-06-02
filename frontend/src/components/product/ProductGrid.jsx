import ProductCard from './ProductCard';

export default function ProductGrid({ title, products }) {
  return (
    <section className="my-12">
      <h2 className="text-3xl font-bold mb-6">{title}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* We map over the array of products and render a card for each one */}
        {products.map(product => (
          <ProductCard key={product._id} product={product} />
        ))}
      </div>
    </section>
  );
}