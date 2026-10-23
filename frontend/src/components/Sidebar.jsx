
function Sidebar({ role, activePage, onNavigate, onLogout }) {
  const commonPages = [
    { label: 'Dashboard', value: 'Dashboard' },
   
  ];

  const rolePages = {
    DIRECTOR: [
      { label: 'Manage Users', value: 'Manage Users' },
      { label: 'Manage Courses', value: 'Manage Courses' },
    ],

    TEACHER: [
      { label: 'Manage Courses', value: 'Manage Courses' },
      { label: 'Manage Assignments', value: 'Manage Assignments' },
      { label: 'Grade Assignments', value: 'Grade Assignments' },
    ],

    STUDENT: [
      { label: 'Browse Courses', value: 'Browse Courses' },
      { label: 'Assignments', value: 'Assignments' },
      { label: 'Learning Materials', value: 'Learning Materials' },
    ],
  };

  const pages = [
    ...commonPages,
    ...(rolePages[role] || []),
    { label: 'My Profile', value: 'My Profile' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon small">L</div>
        <span>LearnHub</span>
      </div>

      <p className="sidebar-label">MENU</p>

      <nav>
        {pages.map((page) => (
          <button
            key={page.value}
            type="button"
            className={`nav-link ${
              activePage === page.value ? 'active' : ''
            }`}
            onClick={() => onNavigate(page.value)}
          >
            {page.label}
          </button>
        ))}
      </nav>

      <button
        type="button"
        className="logout-button"
        onClick={onLogout}
      >
        Sign Out
      </button>
    </aside>
  );
}

export default Sidebar;
