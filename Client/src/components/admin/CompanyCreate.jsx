import PageHeading from '../design/PageHeading';
import Footer from '../shared/Footer';
import { useNavigate, Link } from 'react-router-dom';
import { useCreateCompanyMutation, errorMessage } from '@/services/api';
import Navbar from '../shared/Navbar';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
export default function CompanyCreate() {
  const [create, { isLoading, error }] = useCreateCompanyMutation();
  const navigate = useNavigate();
  async function submit(event) {
    event.preventDefault();
    try {
      const result = await create({
        companyName: new FormData(event.currentTarget).get('companyName'),
      }).unwrap();
      navigate(`/admin/companies/${result.company._id}`);
    } catch {
      /* Render error. */
    }
  }
  return (
    <>
      <Navbar />
      <main className="site-container form-page">
        <PageHeading
          eyebrow="GIVE YOUR COMPANY A HOME"
          title="Big ideas start somewhere."
          description="Let’s introduce the company behind your next great opportunity."
        />
        <section className="surface form-panel">
          <form onSubmit={submit} className="space-y-4">
            <label className="block">
              Company name
              <Input name="companyName" required maxLength={200} />
            </label>
            {error && <p role="alert">{errorMessage(error)}</p>}
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Creating…' : 'Create company'}
            </Button>
            <Link className="ml-4 underline" to="/admin/companies">
              Cancel
            </Link>
          </form>
        </section>
      </main>
      <Footer />
    </>
  );
}
