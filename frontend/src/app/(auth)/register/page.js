'use client';

import { useState } from 'react';
import { useAuth } from '../../../context/AuthContext'; // 1. Import useAuth

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // 2. Add state for loading and errors
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const { register } = useAuth(); // Get the register function from our context

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); // Show a loading state
    setError(null);   // Clear previous errors

    try {
      // 3. Call the register function with the form data
      await register(name, email, password);
      // On success, the AuthContext will automatically redirect to the dashboard
    } catch (err) {
      // If the backend sends an error, display it
      setError('Registration failed. The email might already be in use.');
      setLoading(false); // Stop loading
    }
  };

  return (
    <div>
      <h1>Create an Account</h1>
      <form onSubmit={handleSubmit}>
        <input 
          type="text" 
          placeholder="Name" 
          value={name} 
          onChange={(e) => setName(e.target.value)} 
          required 
        />
        <br /><br />
        <input 
          type="email" 
          placeholder="Email" 
          value={email} 
          onChange={(e) => setEmail(e.target.value)} 
          required 
        />
        <br /><br />
        <input 
          type="password" 
          placeholder="Password" 
          value={password} 
          onChange={(e) => setPassword(e.target.value)} 
          required 
        />
        <br /><br />

        {/* Display the error message if one exists */}
        {error && <p style={{ color: 'red' }}>{error}</p>}
        
        {/* Disable the button while loading to prevent multiple clicks */}
        <button type="submit" disabled={loading}>
          {loading ? 'Registering...' : 'Register'}
        </button>
      </form>
    </div>
  );
}