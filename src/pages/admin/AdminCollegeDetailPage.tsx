import { useParams } from 'react-router-dom';
import { CollegeEditor } from '../../components/admin/CollegeEditor';

export function AdminCollegeDetailPage() {
  const { id } = useParams();
  return <CollegeEditor collegeId={id} />;
}
