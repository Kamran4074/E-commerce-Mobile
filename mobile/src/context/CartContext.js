import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as API from '../services/endpoints';
import { useAuth } from './AuthContext';

const EMPTY_CART = { items: [], totalItems: 0, totalPrice: 0 };
const CartContext = createContext(null);

// The cart lives on the server. Every action returns the updated cart,
// which we store here so all screens (and the tab badge) stay in sync.
export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const save = ({ items, totalItems, totalPrice }) => setCart({ items, totalItems, totalPrice });

  const refreshCart = useCallback(async () => {
    setLoading(true);
    try {
      save(await API.getCart());
    } finally {
      setLoading(false);
    }
  }, []);

  // Load the cart after login, clear it after logout
  useEffect(() => {
    if (user) refreshCart().catch(() => {});
    else setCart(EMPTY_CART);
  }, [user, refreshCart]);

  const addToCart = async (productId, quantity = 1) => save(await API.addCartItem(productId, quantity));
  const updateQuantity = async (productId, quantity) => save(await API.updateCartItem(productId, quantity));
  const removeFromCart = async (productId) => save(await API.removeCartItem(productId));
  const resetCart = () => setCart(EMPTY_CART); // after an order the server already cleared it

  const value = useMemo(
    () => ({ ...cart, loading, refreshCart, addToCart, updateQuantity, removeFromCart, resetCart }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cart, loading, refreshCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
