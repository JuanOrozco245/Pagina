import ProductCard from './ProductCard';
import styles from './ProductGrid.module.css';

export default function ProductGrid({ productos, prioridad = 0 }) {
  return (
    <div className={styles.grid}>
      {productos.map((p, i) => (
        <ProductCard key={p.slug} producto={p} prioridad={i < prioridad} />
      ))}
    </div>
  );
}
