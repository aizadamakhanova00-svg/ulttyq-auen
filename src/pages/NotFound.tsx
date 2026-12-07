import { Link } from 'react-router-dom';
import { Logo } from '../components/Ornament';

export default function NotFound() {
  return (
    <div className="page grid min-h-[70vh] place-items-center text-center">
      <div>
        <Logo className="mx-auto h-24 w-24 opacity-80" />
        <h1 className="mt-6 font-display text-4xl text-cream-50">Бұл жол далада адасып кетті</h1>
        <p className="mt-2 text-cream-100/70">Мұндай бет табылмады. Басты бетке оралып, саяхатты жалғастыр.</p>
        <Link to="/" className="btn-gold mt-6 inline-flex">Басты бетке оралу</Link>
      </div>
    </div>
  );
}
