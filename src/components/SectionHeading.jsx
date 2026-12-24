import { Link } from 'react-router-dom';

export default function SectionHeading({ title, seeAllTo, seeAllLabel = 'See all' }) {
  return (
    <div className="section-heading">
      <h2>{title}</h2>
      {seeAllTo && (
        <Link className="see-all" to={seeAllTo}>
          {seeAllLabel} →
        </Link>
      )}
    </div>
  );
}
