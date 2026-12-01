import PageHeading from '../design/PageHeading';
import Footer from '../shared/Footer';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useCompanyQuery, useUpdateCompanyMutation, errorMessage } from '@/services/api';
import Navbar from '../shared/Navbar';
import QueryState from '../QueryState';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
export default function CompanySetup() {
  const { id } = useParams();
  const query = useCompanyQuery(id);
  const [update, { isLoading, error }] = useUpdateCompanyMutation();
  const navigate = useNavigate();
  async function submit(event) {
    event.preventDefault();
    const body = new FormData(event.currentTarget);
    if (!body.get('file')?.size) body.delete('file');
    try {
      await update({ id, body }).unwrap();
      navigate('/admin/companies');
    } catch {
      /* Render error. */
    }
  }
  const company = query.currentData?.company;
  return (
    <>
      <Navbar />
      <main className="site-container form-page">
        <Link className="underline" to="/admin/companies">
          Back to companies
        </Link>
        <PageHeading
          eyebrow="MAKE A GOOD FIRST IMPRESSION"
          title="Tell your company’s story."
          description="Help the right people see what makes your team, yours."
        />
        <section className="surface form-panel">
          <QueryState query={query}>
            {company && (
              <form key={company._id} onSubmit={submit} className="space-y-4">
                {[
                  ['companyName', 'Company name', 'text'],
                  ['description', 'Description', 'text'],
                  ['website', 'Website', 'url'],
                  ['location', 'Location', 'text'],
                ].map(([name, label, type]) => (
                  <label className="block" key={name}>
                    {label}
                    <Input
                      name={name}
                      type={type}
                      defaultValue={company[name] || ''}
                      required={name === 'companyName'}
                      maxLength={name === 'description' ? 5000 : name === 'website' ? 2000 : 200}
                    />
                  </label>
                ))}
                {company.logo && (
                  <img
                    src={company.logo}
                    alt={`${company.companyName} logo`}
                    className="h-16 w-16 object-contain"
                  />
                )}
                <label className="block">
                  Replace logo (JPG, PNG, WebP; up to 5 MB)
                  <Input name="file" type="file" accept="image/jpeg,image/png,image/webp" />
                </label>
                {error && <p role="alert">{errorMessage(error)}</p>}
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Saving…' : 'Save company'}
                </Button>
              </form>
            )}
          </QueryState>
        </section>
      </main>
      <Footer />
    </>
  );
}
