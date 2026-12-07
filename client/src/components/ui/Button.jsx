// Buttons are at least 40 px high (UI-2): size "md" is 40 px, "lg" is 48 px.
// Renders a router Link when `to` is given, otherwise a <button>.
import { Link } from 'react-router';
import Icon from './Icon.jsx';

const VARIANTS = {
  primary: 'bg-forest text-white hover:bg-forest-dark',
  secondary: 'bg-card text-forest ring-[1.5px] ring-inset ring-forest hover:bg-forest-tint',
  ghost: 'text-ink hover:bg-sunken',
  light: 'bg-white text-forest hover:bg-forest-tint',
  danger: 'bg-danger text-white hover:opacity-90',
};
const SIZES = {
  md: 'min-h-10 px-4 text-sm gap-2',
  lg: 'min-h-12 px-6 text-base gap-2',
};

export default function Button({ variant = 'primary', size = 'md', icon, to, className = '', children, ...props }) {
  const classes = `inline-flex items-center justify-center rounded-md font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
  const content = (
    <>
      {icon && <Icon name={icon} size={size === 'lg' ? 20 : 18} />}
      {children}
    </>
  );
  return to ? (
    <Link to={to} className={classes} {...props}>{content}</Link>
  ) : (
    <button type="button" className={classes} {...props}>{content}</button>
  );
}
