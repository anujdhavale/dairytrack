import { useState, useEffect } from 'react';

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address: string;
  defaultQuantity: number; // liters
  pricePerLiter: number;
  active: boolean;
  createdAt: number;
}

export interface Delivery {
  id: string;
  customerId: string;
  date: string; // YYYY-MM-DD
  session: 'morning' | 'evening';
  quantity: number;
  priceAtTime: number;
  totalAmount: number;
  notes?: string;
  createdAt: number;
}

export function useDairyStore() {
  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem('dairy_customers');
    return saved ? JSON.parse(saved) : [];
  });

  const [deliveries, setDeliveries] = useState<Delivery[]>(() => {
    const saved = localStorage.getItem('dairy_deliveries');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('dairy_customers', JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem('dairy_deliveries', JSON.stringify(deliveries));
  }, [deliveries]);

  const addCustomer = (customer: Omit<Customer, 'id' | 'createdAt' | 'active'>) => {
    const newCustomer: Customer = {
      ...customer,
      id: crypto.randomUUID(),
      active: true,
      createdAt: Date.now(),
    };
    setCustomers(prev => [...prev, newCustomer]);
    return newCustomer;
  };

  const updateCustomer = (id: string, updates: Partial<Customer>) => {
    setCustomers(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const deleteCustomer = (id: string) => {
    setCustomers(prev => prev.filter(c => c.id !== id));
    setDeliveries(prev => prev.filter(d => d.customerId !== id));
  };

  const logDelivery = (delivery: Omit<Delivery, 'id' | 'createdAt' | 'totalAmount'>) => {
    const newDelivery: Delivery = {
      ...delivery,
      id: crypto.randomUUID(),
      totalAmount: delivery.quantity * delivery.priceAtTime,
      createdAt: Date.now(),
    };
    // Update if already exists for same customer, date AND session
    setDeliveries(prev => {
      const existingIndex = prev.findIndex(d => 
        d.customerId === delivery.customerId && 
        d.date === delivery.date && 
        d.session === delivery.session
      );
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = newDelivery;
        return updated;
      }
      return [...prev, newDelivery];
    });
    return newDelivery;
  };

  const deleteDelivery = (id: string) => {
    setDeliveries(prev => prev.filter(d => d.id !== id));
  };

  return {
    customers,
    deliveries,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    logDelivery,
    deleteDelivery,
  };
}
