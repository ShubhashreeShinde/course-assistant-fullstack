import FacultyCourses from "./FacultyCourses";

// The backend's GET/PUT/POST /api/courses routes already scope
// differently for admins (see routes/courses.js: "mine" returns every
// course for an admin, and PUT lets an admin reassign facultyId) — so
// rather than duplicating a near-identical page, the admin course
// manager is just FacultyCourses rendered for a user whose role is
// "admin". FacultyCourses itself checks user.role to show the extra
// faculty-reassignment field and the "(all courses)" heading.
export default function AdminCourses({ user }) {
  return <FacultyCourses user={user} />;
}
