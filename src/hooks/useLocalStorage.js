import { useState, useEffect } from 'react'

/**
 * Generic localStorage hook with JSON serialization.
 * @param {string} key - localStorage key
 * @param {*} initialValue - default value if key not found
 */
function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key)
      return item ? JSON.parse(item) : initialValue
    } catch {
      return initialValue
    }
  })

  const setValue = (value) => {
    try {
      setStoredValue((current) => {
        const valueToStore = value instanceof Function ? value(current) : value
        try {
          window.localStorage.setItem(key, JSON.stringify(valueToStore))
        } catch (err) {
          console.warn(`useLocalStorage: could not save key "${key}"`, err)
        }
        return valueToStore
      })
    } catch (err) {
      console.warn(`useLocalStorage: could not save key "${key}"`, err)
    }
  }

  const removeValue = () => {
    try {
      setStoredValue(initialValue)
      window.localStorage.removeItem(key)
    } catch (err) {
      console.warn(`useLocalStorage: could not remove key "${key}"`, err)
    }
  }

  return [storedValue, setValue, removeValue]
}

export default useLocalStorage
