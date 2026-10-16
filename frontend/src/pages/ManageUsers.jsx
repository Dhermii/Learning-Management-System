
import { useEffect, useState } from 'react';
import { apiRequest } from '../api';

function getErrorMessage(error) {
  return error instanceof Error
    ? error.message
    : 'Something went wrong.';
}

export default function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'STUDENT',
  });

  async function loadUsers() {
    setLoading(true);
    setError('');

    try {
      const response = await apiRequest('/api/users');
      setUsers(Array.isArray(response) ? response : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (
      !form.firstName.trim() ||
      !form.lastName.trim() ||
      !form.email.trim() ||
      !form.password
    ) {
      setError('Please complete all fields.');
      return;
    }

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSaving(true);

    try {
      await apiRequest('/api/users', {
        method: 'POST',
        body: JSON.stringify({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
        }),
      });

      setForm({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        role: 'STUDENT',
      });

      setMessage('User created successfully!');

      await loadUsers();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function getFullName(user) {
    if (user.firstName || user.lastName) {
      return [user.firstName, user.lastName]
        .filter(Boolean)
        .join(' ');
    }

    return user.name || user.fullName || 'User';
  }

  return (
    <section className="simple-panel">
      <h2>Manage Users</h2>
      <p>Create accounts and view registered users.</p>

      {error && (
        <p className="submission-message" role="alert">
          {error}
        </p>
      )}

      {message && (
        <p className="submission-message" role="status">
          {message}
        </p>
      )}

      <form className="submission-form" onSubmit={handleSubmit}>
        <label htmlFor="user-firstName">First name</label>
        <input
          id="user-firstName"
          name="firstName"
          type="text"
          value={form.firstName}
          onChange={handleChange}
          required
          placeholder="Enter first name"
        />

        <label htmlFor="user-lastName">Last name</label>
        <input
          id="user-lastName"
          name="lastName"
          type="text"
          value={form.lastName}
          onChange={handleChange}
          required
          placeholder="Enter last name"
        />

        <label htmlFor="user-email">Email address</label>
        <input
          id="user-email"
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          required
          placeholder="Enter email address"
        />

        <label htmlFor="user-password">Temporary password</label>
        <input
          id="user-password"
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          required
          minLength={8}
          placeholder="At least 8 characters"
          autoComplete="new-password"
        />

        <label htmlFor="user-role">Account role</label>
        <select
          id="user-role"
          name="role"
          value={form.role}
          onChange={handleChange}
          required
        >
          <option value="STUDENT">Student</option>
          <option value="TEACHER">Teacher</option>
          <option value="DIRECTOR">Director</option>
        </select>

        <button
          type="submit"
          className="course-button"
          disabled={saving}
        >
          {saving ? 'Creating user...' : 'Create User'}
        </button>
      </form>

      <h3>Registered Users</h3>

      {loading ? (
        <p>Loading users...</p>
      ) : users.length === 0 ? (
        <p>No users found.</p>
      ) : (
        <div className="users-list">
          {users.map((user, index) => (
            <article
              className="assignment-item"
              key={user.id ?? user.email ?? index}
            >
              <h3>{getFullName(user)}</h3>
              <p>{user.email}</p>
              <p>
                Role: {user.role || 'Unknown'}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
