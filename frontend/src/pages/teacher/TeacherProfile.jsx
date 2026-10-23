
import './TeacherProfile.css';

function TeacherProfile({ user }) {
  const fullName =
    user?.fullName ||
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.name ||
    user?.username ||
    'Teacher';

  const email = user?.email || 'Not provided';
  const role = user?.role || 'TEACHER';

  return (
    <section className="teacher-profile-page">
      <header className="teacher-profile-heading">
        <h2>My Profile</h2>
        <p>View your account information.</p>
      </header>

      <article className="teacher-profile-card">
        <div className="teacher-profile-banner" />

        <div className="teacher-profile-body">
          <div className="teacher-profile-avatar">
            {fullName.charAt(0).toUpperCase()}
          </div>

         <h3>{fullName}</h3>
          <span className="teacher-profile-role">{role}</span>

          <div className="teacher-profile-fields">
           

            <div className="teacher-profile-field">
              <span>Email address</span>
              <strong>{email}</strong>
            </div>

            <div className="teacher-profile-field">
              <span>Account role</span>
              <strong>{role}</strong>
            </div>

            {user?.id != null && (
              <div className="teacher-profile-field">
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

export default TeacherProfile;
