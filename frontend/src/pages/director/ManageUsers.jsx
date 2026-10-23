
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api';
import './ManageUsers.css';

const initialForm = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  role: 'STUDENT',
};

function getErrorMessage(error) {
  return error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.';
}

function getFullName(user) {
  if (user.firstName || user.lastName) {
    return [user.firstName, user.lastName]
      .filter(Boolean)
      .join(' ');
  }

  return user.name || user.fullName || 'User';
}

function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState(initialForm);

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

      setForm(initialForm);
      setMessage('User created successfully!');
      await loadUsers();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(user) {
    // Treat only an explicit false value as inactive.
    const nextActive = user.active === false;

    setError('');
    setMessage('');
    setUpdatingUserId(user.id);

    try {
      const updatedUser = await apiRequest(
        `/api/users/${user.id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            active: nextActive,
          }),
        }
      );

      // Use the server response as the source of truth.
      setUsers((previousUsers) =>
        previousUsers.map((item) =>
          item.id === user.id
            ? {
                ...item,
                ...(updatedUser || {}),
                active:
                  typeof updatedUser?.active === 'boolean'
                    ? updatedUser.active
                    : nextActive,
              }
            : item
        )
      );

      setMessage(
        `${getFullName(user)}'s account was ${
          nextActive ? 'activated' : 'deactivated'
        } successfully.`
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingUserId(null);
    }
  }

  return (
    <section className="manage-users-page">
      <div className="manage-users-heading">
        <div>
          <h2>Manage Users</h2>
          <p>Create accounts and manage registered users.</p>
        </div>

        <div className="manage-users-count">
          <span>Total users</span>
          <strong>{loading ? '—' : users.length}</strong>
        </div>
      </div>

      {error && (
        <p className="mu-message mu-error" role="alert">
          {error}
        </p>
      )}

      {message && (
        <p className="mu-message mu-success" role="status">
          {message}
        </p>
      )}

      <div className="mu-content-grid">
        {/* Create user form */}
        <section className="mu-panel">
          <h3>Create User Account</h3>
          <p className="mu-panel-description">
            Create a login account for a student, teacher, or director.
          </p>

          <form className="mu-form" onSubmit={handleSubmit}>
            <label htmlFor="mu-firstName">First name</label>
            <input
              id="mu-firstName"
              name="firstName"
              type="text"
              value={form.firstName}
              onChange={handleChange}
              required
              placeholder="Enter first name"
              autoComplete="given-name"
            />

            <label htmlFor="mu-lastName">Last name</label>
            <input
              id="mu-lastName"
              name="lastName"
              type="text"
              value={form.lastName}
              onChange={handleChange}
              required
              placeholder="Enter last name"
              autoComplete="family-name"
            />

            <label htmlFor="mu-email">Email address</label>
            <input
              id="mu-email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
              placeholder="Enter email address"
              autoComplete="email"
            />

            <label htmlFor="mu-password">Temporary password</label>
            <input
              id="mu-password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              required
              minLength={8}
              placeholder="At least 8 characters"
              autoComplete="new-password"
            />

            <label htmlFor="mu-role">Account role</label>
            <select
              id="mu-role"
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
              className="mu-primary-button"
              disabled={saving}
            >
              {saving ? 'Creating user...' : 'Create User'}
            </button>
          </form>
        </section>

        {/* Registered users */}
        <section className="mu-panel">
          <div className="mu-list-heading">
            <div>
              <h3>Registered Users</h3>
              <p className="mu-panel-description">
                View accounts and change their activation status.
              </p>
            </div>

            <button
              type="button"
              className="mu-secondary-button"
              onClick={loadUsers}
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Refresh'}
            </button>
          </div>

          {loading ? (
            <p className="mu-empty">Loading users...</p>
          ) : users.length === 0 ? (
            <p className="mu-empty">No users found.</p>
          ) : (
            <div className="mu-users-list">
              {users.map((item, index) => {
                const isActive = item.active !== false;
                const isUpdating = updatingUserId === item.id;

                return (
                  <article
                    className="mu-user-item"
                    key={item.id ?? item.email ?? index}
                  >
                    <div className="mu-user-avatar">
                      {getFullName(item).charAt(0).toUpperCase()}
                    </div>

                    <div className="mu-user-details">
                      <strong>{getFullName(item)}</strong>
                      <span>
                        {item.email || 'No email provided'}
                      </span>
                    </div>

                    <span className="mu-role-badge">
                      {item.role || 'Unknown'}
                    </span>

                    <span
                      className={`mu-status-badge ${
                        isActive
                          ? 'mu-status-active'
                          : 'mu-status-inactive'
                      }`}
                    >
                      {isActive ? 'Active' : 'Inactive'}
                    </span>

                    <button
                      type="button"
                      className={
                        isActive
                          ? 'mu-deactivate-button'
                          : 'mu-activate-button'
                      }
                      onClick={() => handleToggleStatus(item)}
                      disabled={isUpdating || item.id == null}
                      aria-label={`${
                        isActive ? 'Deactivate' : 'Activate'
                      } account for ${getFullName(item)}`}
                    >
                      {isUpdating
                        ? 'Updating...'
                        : isActive
                          ? 'Deactivate'
                          : 'Activate'}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}

export default ManageUsers;
