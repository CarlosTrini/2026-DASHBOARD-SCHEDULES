"use client";

import React, { useEffect, useRef, useState, useImperativeHandle } from "react";
import { ChevronDown, X } from "lucide-react";

export interface MultiSelectOption {
  value?: string;
  label?: string;
  id?: string;
  name?: string;
  [key: string]: any;
}

export interface MultiSelectProps {
  label?: string;
  name?: string;
  id?: string;
  options: MultiSelectOption[];
  defaultSelected?: string[];
  defaultValue?: string[];
  value?: string[];
  onChange?: ((selected: string[]) => void) | ((e: any) => void);
  onBlur?: (e: any) => void;
  disabled?: boolean;
  placeholder?: string;
  error?: boolean;
  className?: string;
}

const MultiSelect = React.forwardRef<HTMLSelectElement, MultiSelectProps>(
  (
    {
      label,
      name,
      id,
      options = [],
      defaultSelected = [],
      defaultValue,
      value,
      onChange,
      onBlur,
      disabled = false,
      placeholder = "Seleccionar opciones",
      error = false,
      className = "",
    },
    ref
  ) => {
    // Normalizar valores iniciales
    const initialValues = value ?? defaultValue ?? defaultSelected ?? [];
    const isControlled = value !== undefined;

    const [internalSelected, setInternalSelected] = useState<string[]>(initialValues);
    const selectedOptions = isControlled ? value : internalSelected;

    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const hiddenSelectRef = useRef<HTMLSelectElement>(null);

    // Permite que react-hook-form o cualquier ref apunte al select subyacente
    useImperativeHandle(ref, () => hiddenSelectRef.current as HTMLSelectElement);

    // Si cambian los defaultSelected / defaultValue de forma asíncrona (ej. al cargar TanStack Query)
    useEffect(() => {
      if (!isControlled) {
        const next = defaultValue ?? defaultSelected;
        if (next && next.length > 0) {
          setInternalSelected(next);
        }
      }
    }, [isControlled, JSON.stringify(defaultValue), JSON.stringify(defaultSelected)]);

    // Cerrar al dar click fuera
    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (
          dropdownRef.current &&
          !dropdownRef.current.contains(event.target as Node)
        ) {
          if (isOpen) {
            setIsOpen(false);
            onBlur?.({
              target: {
                name: name || id || "",
                value: selectedOptions,
              },
            } as any);
          }
        }
      };

      if (isOpen) {
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
          document.removeEventListener("mousedown", handleClickOutside);
        };
      }
    }, [isOpen, onBlur, name, id, selectedOptions]);

    // Helpers para extraer value y label independientemente de si viene { value, label } o { id, name }
    const getOptionValue = (opt: MultiSelectOption): string =>
      opt.value ?? opt.id ?? "";

    const getOptionLabel = (opt: MultiSelectOption): string =>
      opt.label ?? opt.name ?? opt.value ?? opt.id ?? "";

    // Dispara el cambio compatible con (selected: string[]) y con React Hook Form register.onChange({ target })
    const triggerChange = (newSelected: string[]) => {
      if (!isControlled) {
        setInternalSelected(newSelected);
      }

      if (onChange) {
        // Objeto híbrido: es un Array real (para handlers normales)
        // pero incluye la propiedad .target (para react-hook-form)
        const hybridEvent = Object.assign([...newSelected], {
          target: {
            name: name || id || "",
            value: newSelected,
          },
        });

        onChange(hybridEvent as any);
      }
    };

    const handleSelect = (optionValue: string) => {
      const newSelected = selectedOptions.includes(optionValue)
        ? selectedOptions.filter((v) => v !== optionValue)
        : [...selectedOptions, optionValue];

      triggerChange(newSelected);
    };

    const handleRemove = (optionValue: string) => {
      const newSelected = selectedOptions.filter((v) => v !== optionValue);
      triggerChange(newSelected);
    };

    const toggleDropdown = () => {
      if (!disabled) {
        setIsOpen((prev) => {
          const next = !prev;
          if (!next) {
            onBlur?.({
              target: {
                name: name || id || "",
                value: selectedOptions,
              },
            } as any);
          }
          return next;
        });
      }
    };

    const borderClasses = error
      ? "border-error focus-within:border-error-light focus-within:ring-3 focus-within:ring-error/20 dark:border-error-dark"
      : "border-gray-light focus-within:border-brand-light focus-within:ring-3 focus-within:ring-brand/10 dark:border-gray-dark";

    return (
      <div className={`w-full ${className}`} ref={dropdownRef}>
        {label && (
          <label
            htmlFor={id || name}
            className="mb-1.5 block text-sm font-medium text-gray-dark dark:text-gray-light"
          >
            {label}
          </label>
        )}

        <div className="relative">
          {/* Select nativo oculto para compatibilidad con accesibilidad, formularios HTML y React Hook Form */}
          <select
            ref={hiddenSelectRef}
            name={name}
            id={id}
            multiple
            value={selectedOptions}
            onChange={() => { }}
            onBlur={onBlur}
            disabled={disabled}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
          >
            {options.map((opt) => {
              const val = getOptionValue(opt);
              return (
                <option
                  key={val}
                  value={val}>
                  {getOptionLabel(opt)}
                </option>
              );
            })}
          </select>

          {/* Trigger visual del Dropdown */}
          <div
            onClick={toggleDropdown}
            className={`flex min-h-11 w-full cursor-pointer items-center justify-between rounded-lg border bg-transparent px-3 py-1.5 shadow-theme-xs transition dark:bg-gray-dark ${borderClasses} ${disabled ? "cursor-not-allowed opacity-50 bg-light" : ""
              }`}
          >
            <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
              {selectedOptions.length > 0 ? (
                selectedOptions.map((val) => {
                  const opt = options.find((o) => getOptionValue(o) === val);
                  const displayLabel = opt ? getOptionLabel(opt) : val;

                  return (
                    <span
                      key={val}
                      className="inline-flex items-center gap-1 rounded-md bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand dark:bg-brand/20 dark:text-brand-light"
                    >
                      <span className="truncate max-w-40">{displayLabel}</span>
                      {!disabled && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemove(val);
                          }}
                          className="hover:text-brand-dark dark:hover:text-light cursor-pointer"
                          aria-label={`Eliminar ${displayLabel}`}
                        >
                          <X className="size-3" />
                        </button>
                      )}
                    </span>
                  );
                })
              ) : (
                <span className="text-sm text-gray/40 dark:text-light-accent/30">
                  {placeholder}
                </span>
              )}
            </div>

            <ChevronDown
              className={`size-4 text-gray dark:text-gray-light transition-transform duration-200 shrink-0 ml-2 ${isOpen ? "rotate-180" : ""
                }`}
            />
          </div>

          {/* Menú desplegable */}
          {isOpen && (
            <div className="absolute top-full left-0 z-50 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-gray-light bg-light-accent p-1 shadow-theme-lg dark:border-gray dark:bg-gray-dark animate-in fade-in zoom-in-95 duration-100">
              {options.length > 0 ? (
                options.map((option) => {
                  const optValue = getOptionValue(option);
                  const optLabel = getOptionLabel(option);
                  const isSelected = selectedOptions.includes(optValue);

                  return (
                    <div
                      key={optValue}
                      onClick={() => handleSelect(optValue)}
                      className={`flex cursor-pointer items-center justify-between rounded-md px-3 py-2 text-sm transition ${isSelected
                          ? "bg-brand/10 font-semibold text-brand dark:bg-brand/20 dark:text-brand-light"
                          : "text-gray-dark hover:bg-light dark:text-gray-light dark:hover:bg-light-accent/5"
                        }`}
                    >
                      <span className="truncate">{optLabel}</span>
                      {isSelected && <X className="size-3.5 text-brand shrink-0" />}
                    </div>
                  );
                })
              ) : (
                <div className="px-3 py-2 text-xs text-gray dark:text-gray-light italic text-center">
                  No hay opciones disponibles
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }
);

MultiSelect.displayName = "MultiSelect";

export default MultiSelect;
