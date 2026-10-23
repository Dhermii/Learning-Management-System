
import ExistingManageCourses from '../ManageCourses';
import './ManageCourses.css';

function ManageCourses() {
  return (
    <section className="teacher-manage-courses">
      <header className="tmc-heading">
        <h2>Manage Courses</h2>
        <p>
          Manage course information, modules, and learning materials.
        </p>
      </header>

      <ExistingManageCourses />
    </section>
  );
}

export default ManageCourses;
