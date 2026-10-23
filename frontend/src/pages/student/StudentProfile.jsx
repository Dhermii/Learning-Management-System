import './StudentProfile.css';

function StudentProfile({ user }) {
  const firstName =
    user?.firstName ??
    user?.first_name ??
    '';

  const lastName =
    user?.lastName ??
    user?.last_name ??
    '';

  const fullName =
    [firstName, lastName]
      .filter((name) => String(name).trim() !== '')
      .join(' ')
      .trim() ||
    user?.name ||
    user?.fullName ||
    user?.full_name ||
    user?.username ||
    'Student';

  const email = user?.email || 'Not provided';
  const role = user?.role || 'STUDENT';

  const fields = [
    {
      label: 'Email address',
      value: email,
    },
    {
      label: 'Role',
      value: role,
    },
  ];

  return (
    <section className="student-profile-page">
      <div className="student-profile-heading">
        <h1>My Profile</h1>
        <p>
          View the account details associated with your LMS account.
        </p>
      </div>

      <article className="student-profile-card">
        <div className="student-profile-banner">
          <div
            className="student-profile-avatar"
            aria-hidden="true"
          >
            {fullName.charAt(0).toUpperCase()}
          </div>

          <div>
            <h2>{fullName}</h2>
            <p>{email}</p>

            <span className="student-role-badge">
              {role}
            </span>
          </div>
        </div>

        <div className="student-profile-details">
          <h3>Account information</h3>

          {fields.map((field) => (
            <div
              className="student-profile-row"
              key={field.label}
            >
              <span>{field.label}</span>
              <strong>{String(field.value)}</strong>
            </div>
          ))}
        </div>

        <p className="student-profile-note">
          Your account information is managed by your LMS administrator.
        </p>
      </article>
    </section>
  );
}

export default StudentProfile;
