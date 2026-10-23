
function Header({ user, activePage }) {
  const displayName =
    user?.fullName ||
    user?.name ||
    user?.username ||
    'User';

  const displayRole = user?.role
    ? user.role.charAt(0) + user.role.slice(1).toLowerCase()
    : 'User';

  return (
    <header className="dashboard-header">
      <div className="header-page-info">
        <h1>{activePage || 'Dashboard'}</h1>
        <p>Welcome back, {displayName}</p>
      </div>

      <div className="header-user">
        <div className="header-avatar">
          {displayName.charAt(0).toUpperCase()}
        </div>

        <div className="header-user-info">
          <span className="header-user-name">
            {displayName}
          </span>
          <span className="header-user-role">
            {displayRole}
          </span>
        </div>
      </div>
    </header>
  );
}

export default Header;
