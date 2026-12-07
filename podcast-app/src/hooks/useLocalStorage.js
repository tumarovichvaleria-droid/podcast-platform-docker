import { useState, useEffect } from "react";

export function useLocalStorage(key, initialValue) {
  const [data, setData] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  
  useEffect(() => {
    const timer = setTimeout(() => {
      const saved = localStorage.getItem(key);
      if (saved) {
        try {
          setData(JSON.parse(saved));
        } catch (e) {
          console.error(`Ошибка чтения ключа "${key}" из localStorage`, e);
          setData(initialValue);
        }
      } else {
        setData(initialValue);
      }
      setIsLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, [key]);

 
  useEffect(() => {
    if (!isLoading) {
      const handler = setTimeout(() => {
        localStorage.setItem(key, JSON.stringify(data));
      }, 500);
      return () => clearTimeout(handler);
    }
  }, [key, data, isLoading]);

  return [data, setData, isLoading];
}