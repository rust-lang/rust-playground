import React, { type JSX } from 'react';

import MenuItem from './MenuItem';

import * as styles from './ConfigElement.module.css';

interface EitherProps<T extends string> extends ConfigElementProps {
  id: string;
  a: T;
  b: T;
  aLabel?: string;
  bLabel?: string;
  value: T;
  onChange: (_: T) => void;
}

export const Either = <T extends string>({
  id,
  a,
  b,
  aLabel = a,
  bLabel = b,
  value,
  onChange,
  ...rest
}: EitherProps<T>) => (
  <ConfigElement {...rest}>
    <div className={styles.toggle}>
      <input
        id={`${id}-a`}
        name={id}
        value={a}
        type="radio"
        checked={value === a}
        onChange={() => onChange(a)}
      />
      <label htmlFor={`${id}-a`}>{aLabel}</label>
      <input
        id={`${id}-b`}
        name={id}
        value={b}
        type="radio"
        checked={value === b}
        onChange={() => onChange(b)}
      />
      <label htmlFor={`${id}-b`}>{bLabel}</label>
    </div>
  </ConfigElement>
);

interface SelectProps<T extends string> extends ConfigElementProps {
  value: T;
  options: [T, string][];
  onChange: (_: T) => void;
}

export const Select = <T extends string>({ value, onChange, options, ...rest }: SelectProps<T>) => {
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    let opt = options.find(([v, _l]) => v === e.target.value);
    if (opt?.[0]) {
      onChange(opt[0]);
    }
  };

  return (
    <ConfigElement {...rest}>
      <select className={styles.select} value={value} onChange={handleChange}>
        {options.map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
    </ConfigElement>
  );
};

interface ConfigElementProps {
  children?: React.ReactNode;
  name: string;
  isDefault?: boolean;
  aside?: JSX.Element;
}

const ConfigElement: React.FC<ConfigElementProps> = ({ name, isDefault, aside, children }) => {
  const actuallyDefault = isDefault ?? true;
  const defaultStyle = actuallyDefault ? styles.name : styles.notDefault;

  return (
    <MenuItem>
      <div className={styles.container}>
        <span className={defaultStyle}>{name}</span>
        <div className={styles.value}>{children}</div>
      </div>
      {aside}
    </MenuItem>
  );
};
