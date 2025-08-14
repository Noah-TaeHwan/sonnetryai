import { useState } from 'react';
import { supabase } from '~/lib/supabase';

export default function AuthTest() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const testSignup = async () => {
    setLoading(true);
    setResult(null);

    try {
      console.log('Testing signup with:', { email, password });
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: 'Test User'
          }
        }
      });

      console.log('Signup result:', { data, error });
      
      setResult({
        success: !error,
        data: data,
        error: error?.message || null,
        fullError: error
      });

    } catch (err) {
      console.error('Signup exception:', err);
      setResult({
        success: false,
        error: 'Exception occurred',
        fullError: err
      });
    } finally {
      setLoading(false);
    }
  };

  const testConnection = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('profiles').select('count').limit(1);
      setResult({
        success: !error,
        message: 'Database connection test',
        data,
        error: error?.message
      });
    } catch (err) {
      setResult({
        success: false,
        message: 'Database connection failed',
        error: err
      });
    } finally {
      setLoading(false);
    }
  };

  const checkAuthConfig = async () => {
    setLoading(true);
    try {
      // Get current session to check auth state
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      
      // Try to get user
      const { data: userData, error: userError } = await supabase.auth.getUser();

      setResult({
        success: true,
        message: 'Auth config check',
        session: sessionData,
        user: userData,
        sessionError: sessionError?.message,
        userError: userError?.message
      });
    } catch (err) {
      setResult({
        success: false,
        message: 'Auth config check failed',
        error: err
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-8">Supabase Auth Test</h1>
        
        <div className="space-y-6">
          {/* Connection Test */}
          <div className="bg-gray-800 p-4 rounded-lg">
            <h2 className="text-lg font-semibold mb-4">Database Connection Test</h2>
            <button
              onClick={testConnection}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded disabled:opacity-50"
            >
              {loading ? 'Testing...' : 'Test Connection'}
            </button>
          </div>

          {/* Auth Config Test */}
          <div className="bg-gray-800 p-4 rounded-lg">
            <h2 className="text-lg font-semibold mb-4">Auth Config Test</h2>
            <button
              onClick={checkAuthConfig}
              disabled={loading}
              className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded disabled:opacity-50"
            >
              {loading ? 'Checking...' : 'Check Auth Config'}
            </button>
          </div>

          {/* Signup Test */}
          <div className="bg-gray-800 p-4 rounded-lg">
            <h2 className="text-lg font-semibold mb-4">Signup Test</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white"
                  placeholder="test@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-md text-white"
                  placeholder="password123"
                />
              </div>
              <button
                onClick={testSignup}
                disabled={loading || !email || !password}
                className="bg-purple-600 hover:bg-purple-700 px-4 py-2 rounded disabled:opacity-50"
              >
                {loading ? 'Testing...' : 'Test Signup'}
              </button>
            </div>
          </div>

          {/* Results */}
          {result && (
            <div className="bg-gray-800 p-4 rounded-lg">
              <h2 className="text-lg font-semibold mb-4">Test Results</h2>
              <div className={`p-4 rounded ${result.success ? 'bg-green-900' : 'bg-red-900'}`}>
                <pre className="text-sm overflow-auto">
                  {JSON.stringify(result, null, 2)}
                </pre>
              </div>
            </div>
          )}

          {/* Quick Test Buttons */}
          <div className="bg-gray-800 p-4 rounded-lg">
            <h2 className="text-lg font-semibold mb-4">Quick Tests</h2>
            <div className="space-x-2">
              <button
                onClick={() => {
                  setEmail('test@gmail.com');
                  setPassword('testpassword123');
                }}
                className="bg-gray-600 hover:bg-gray-700 px-3 py-1 rounded text-sm"
              >
                Gmail Test
              </button>
              <button
                onClick={() => {
                  setEmail('test@example.com');
                  setPassword('testpassword123');
                }}
                className="bg-gray-600 hover:bg-gray-700 px-3 py-1 rounded text-sm"
              >
                Example Test
              </button>
              <button
                onClick={() => {
                  setEmail('test@example.com');
                  setPassword('testpassword123');
                }}
                className="bg-gray-600 hover:bg-gray-700 px-3 py-1 rounded text-sm"
              >
                Example Test
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}