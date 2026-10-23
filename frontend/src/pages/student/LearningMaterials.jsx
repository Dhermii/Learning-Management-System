
import ExistingLearningMaterials from '../LearningMaterials';
import './LearningMaterials.css';


    function LearningMaterials({ courses = [] }) {
  return (
    <section className="student-learning-page">
      <div className="student-learning-heading">
        <div className="student-learning-icon">📂</div>
        <div>
          <h1>Learning Materials</h1>
          <p>
            Access course resources and study materials provided by your teachers.
          </p>
        </div>
      </div>

      <div className="student-learning-content">
        <ExistingLearningMaterials courses={courses} />
      </div>
    </section>
  );
}

export default LearningMaterials;
