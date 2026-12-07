import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as API from '../services/endpoints';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

// Wishlist is stored on the server. `ids` makes "is this product saved?" checks instant for the hearts.
export function WishlistProvider({ children }) {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);

  const refreshWishlist = useCallback(async () => {
    const res = await API.getWishlist();
    setProducts(res.products);
  }, []);

  useEffect(() => {
    if (user) refreshWishlist().catch(() => {});
    else setProducts([]);
  }, [user, refreshWishlist]);

  const ids = useMemo(() => new Set(products.map((p) => p._id)), [products]);

  // Optimistic: the heart changes immediately, and is rolled back if the request fails
  const toggleWishlist = async (product) => {
    const saved = ids.has(product._id);
    const previous = products;
    setProducts(saved ? products.filter((p) => p._id !== product._id) : [product, ...products]);
    try {
      const res = saved ? await API.removeFromWishlist(product._id) : await API.addToWishlist(product._id);
      setProducts(res.products);
      return !saved;
    } catch (err) {
      setProducts(previous);
      throw err;
    }
  };

  const value = useMemo(
    () => ({ products, isWishlisted: (id) => ids.has(id), toggleWishlist, refreshWishlist }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [products, ids, refreshWishlist]
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export const useWishlist = () => useContext(WishlistContext);
