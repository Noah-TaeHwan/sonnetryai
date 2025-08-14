// Cookie utility functions for managing language settings across SSR/CSR

export function setCookie(name: string, value: string, days: number = 365) {
  if (typeof document === 'undefined') return;
  
  const expires = new Date();
  expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000);
  
  // Use Strict SameSite for immediate availability
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Strict;Secure=${location.protocol === 'https:'}`;
  
  // Verify cookie was set immediately
  const verification = getCookie(name);
  if (verification !== value) {
    console.warn('🍪 Cookie setting failed, retrying with Lax SameSite');
    // Fallback to Lax if Strict fails
    document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
  }
}

export function getCookie(name: string, cookieString?: string): string | null {
  const cookies = cookieString || (typeof document !== 'undefined' ? document.cookie : '');
  const value = `; ${cookies}`;
  const parts = value.split(`; ${name}=`);
  
  if (parts.length === 2) {
    return parts.pop()?.split(';').shift() || null;
  }
  
  return null;
}

export function deleteCookie(name: string) {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`;
}

// Get language from cookies (for SSR)
export function getLanguageFromCookies(cookieString?: string): string | null {
  return getCookie('i18nextLng', cookieString);
}

// Language persistence with verification debugging
export function persistLanguage(language: string) {
  if (typeof window !== 'undefined') {
    console.log('💾 persistLanguage called with:', language);
    
    // Step 1: Save to localStorage (primary source of truth)
    try {
      localStorage.setItem('i18nextLng', language);
      const verified = localStorage.getItem('i18nextLng');
      console.log('💾 localStorage saved:', verified, verified === language ? '✅' : '❌');
    } catch (error) {
      console.error('💾 localStorage save failed:', error);
    }

    // Step 2: Set cookie for SSR compatibility
    try {
      const expires = new Date();
      expires.setTime(expires.getTime() + 365 * 24 * 60 * 60 * 1000);
      
      const isSecure = window.location.protocol === 'https:';
      const cookieString = `i18nextLng=${language}; expires=${expires.toUTCString()}; path=/; SameSite=Lax${isSecure ? '; Secure' : ''}`;
      
      document.cookie = cookieString;
      
      const cookieVerified = getCookie('i18nextLng');
      console.log('💾 Cookie saved:', cookieVerified, cookieVerified === language ? '✅' : '❌');
    } catch (error) {
      console.error('💾 Cookie setting failed:', error);
    }
  }
}

// Get language with localStorage priority (simplified)
export function getLanguageFromStorage(): string | null {
  if (typeof window === 'undefined') {
    return null; // Server-side, let loader handle it
  }

  try {
    const lsValue = localStorage.getItem('i18nextLng');
    const cookieValue = getCookie('i18nextLng');
    
    // localStorage takes priority as it's more reliable
    if (lsValue && lsValue !== cookieValue) {
      // Sync cookie to match localStorage
      const expires = new Date();
      expires.setTime(expires.getTime() + 365 * 24 * 60 * 60 * 1000);
      document.cookie = `i18nextLng=${lsValue}; expires=${expires.toUTCString()}; path=/; SameSite=Lax`;
    }
    
    return lsValue || cookieValue || null;
    
  } catch (error) {
    console.error('getLanguageFromStorage failed:', error);
    return getCookie('i18nextLng'); // Fallback to cookie only
  }
}

