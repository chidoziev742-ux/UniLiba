export default function Button({ variant = 'primary', size, className = '', children, ...props }) {
  const cls = ['btn', `btn-${variant}`, size === 'lg' && 'btn-lg', className].filter(Boolean).join(' ');
  return (
    <button className={cls} {...props}>
      {children}
    </button>
  );
}
