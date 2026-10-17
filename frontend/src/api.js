
const API_BASE_URL = 'http://localhost:8080';

let authorizationHeader = null;

// Keep credentials in memory, not localStorage.
export function setCredentials(email, password) {
  const credentials = `${email.trim()}:${password}`;
  const bytes = new TextEncoder().encode(credentials);
  let binary = '';

  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  authorizationHeader = `Basic ${btoa(binary)}`;
}

export function clearCredentials() {
  authorizationHeader = null;
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers);

  if (authorizationHeader) {
    headers.set('Authorization', authorizationHeader);
  }

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Login failed. Check your email and password.');
    }

    if (response.status === 403) {
      throw new Error('Your account does not have permission for this action.');
    }

    const details = await response.text();
    throw new Error(details || `Request failed: ${response.status}`);
  }

  if (response.status === 204) {
    return undefined;
  }

  const text = await response.text();

  if (!text) {
    return undefined;
  }

  return JSON.parse(text);
}


export async function openSubmissionFile(submissionId) {
  // Open a new tab immediately to avoid popup blocking.
  const fileWindow = window.open('about:blank', '_blank');

  if (!fileWindow) {
    throw new Error('Please allow pop-ups for this website to open files.');
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/submissions/${submissionId}/file`,
      {
        headers: authorizationHeader
          ? { Authorization: authorizationHeader }
          : {},
      }
    );

    if (!response.ok) {
      throw new Error(
        response.status === 401
          ? 'Your login has expired. Please log in again.'
          : response.status === 403
            ? 'You do not have permission to open this file.'
            : 'Could not open the uploaded file.'
      );
    }

    const blob = await response.blob();
    const fileUrl = URL.createObjectURL(blob);

    fileWindow.location.href = fileUrl;

    // Release the temporary URL after the browser has time to load it.
    setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);
  } catch (error) {
    fileWindow.close();
    throw error;
  }
}


export async function downloadLearningMaterial(materialId, fileName) {
  const response = await fetch(
    `${API_BASE_URL}/api/learning-materials/${materialId}/download`,
    {
      headers: authorizationHeader
        ? { Authorization: authorizationHeader }
        : {},
    }
  );

  if (!response.ok) {
    throw new Error(
      response.status === 401
        ? 'Your login has expired. Please log in again.'
        : response.status === 403
          ? 'You do not have permission to download this file.'
          : 'Could not download the learning material.'
    );
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = fileName || 'learning-material';
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
