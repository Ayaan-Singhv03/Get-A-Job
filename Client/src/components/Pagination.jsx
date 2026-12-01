import { Button } from './ui/button';
export default function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.pages < 2) return null;
  return (
    <nav aria-label="Pagination" className="flex gap-4 justify-center items-center my-6">
      <Button
        variant="outline"
        disabled={pagination.page <= 1}
        onClick={() => onPage(pagination.page - 1)}
      >
        Previous
      </Button>
      <span>
        Page {pagination.page} of {pagination.pages}
      </span>
      <Button
        variant="outline"
        disabled={pagination.page >= pagination.pages}
        onClick={() => onPage(pagination.page + 1)}
      >
        Next
      </Button>
    </nav>
  );
}
