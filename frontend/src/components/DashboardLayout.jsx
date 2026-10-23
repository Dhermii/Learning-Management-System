
import Sidebar from './Sidebar';
import Header from './Header';

function DashboardLayout({
  user,
  activePage,
  onNavigate,
  onLogout,
  children,
}) {
  return (
    <div className="dashboard-layout">
      <Sidebar
        role={user?.role}
        activePage={activePage}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />

      <div className="dashboard-main">
        <Header
          user={user}
          activePage={activePage}
        />

        <main className="dashboard-content">
          {children}
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
