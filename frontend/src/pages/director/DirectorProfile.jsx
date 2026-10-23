
import './DirectorProfile.css';

function DirectorProfile({ user }) {
  const fullName =
    user?.fullName ||
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.name ||
    user?.username ||
    'Director';

  const email = user?.email || 'Not provided';
  const role = user?.role || 'DIRECTOR';

  return (
    <section className="director-profile-page">
      <div className="director-profile-heading">
        <h2>My Profile</h2>
        <p>View your account information.</p>
      </div>

      <article className="director-profile-card">
        <div className="director-profile-banner" />

        <div className="director-profile-details">
          <div className="director-profile-avatar">
            {fullName.charAt(0).toUpperCase()}
          </div>

          <h3>{fullName}</h3>
          <p className="director-profile-role">{role}</p>

          <div className="director-profile-info">
            <div className="director-profile-field">
              <span>Full name</span>
              <strong>{fullName}</strong>
            </div>

            <div className="director-profile-field">
              <span>Email address</span>
              <strong>{email}</strong>
            </div>

            <div className="director-profile-field">
              <span>Account role</span>
              <strong>{role}</strong>
            </div>

            {user?.id != null && (
              <div className="director-profile-field">
                <span>User ID</span>
                <strong>{user.id}</strong>
              </div>
            )}
          </div>
        </div>
      </article>
    </section>
  );
}

export default DirectorProfile;
