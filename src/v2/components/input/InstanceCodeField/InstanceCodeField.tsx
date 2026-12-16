import { TenantInstance } from '@/services/requests-v2';
import {
  FieldHint,
  FieldLabel,
  fieldBoxClasses,
  listBoxClasses,
  listBoxItemClasses,
  popoverClasses,
} from '@/v2/components/input/Field';
import { useState } from 'react';
import { ComboBox, Input, ListBox, ListBoxItem, Popover, useFilter } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import { twMerge } from 'tailwind-merge';
import IconButton from '../../button/IconButton';
import Icon from '../../ui/Icon';
import { useSchools } from './useSchools';

type Option = TenantInstance & { id: string; isCode?: boolean };

type Props = {
  /** A picked school's code, or the typed text. */
  value: string;
  onChange: (value: string) => void;
  error?: string;
  isEditing: boolean;
  onEditClick: () => void;
  onConfirmClick?: () => void;
  disabled?: boolean;
};

const InstanceCodeField = ({ value, onChange, error, isEditing, onEditClick, onConfirmClick, disabled }: Props) => {
  const { t } = useTranslation();
  const { schools, failed } = useSchools();
  const [text, setText] = useState(value);
  const { contains } = useFilter({ sensitivity: 'base' });

  const typed = text.trim();
  const options: Option[] = typed
    ? [
        ...schools
          .filter((school) => contains(school.name, typed))
          .map((school) => ({ ...school, id: school.instance_code })),
        ...(schools.some((school) => school.name === typed)
          ? []
          : [{ id: `code:${typed}`, instance_code: typed, name: typed, isCode: true }]),
      ]
    : [];

  const handleInputChange = (next: string) => {
    setText(next);
    onChange(schools.find((school) => school.name === next)?.instance_code ?? next);
  };

  return (
    <ComboBox<Option>
      inputValue={text}
      onInputChange={handleInputChange}
      items={options}
      allowsCustomValue
      isDisabled={!isEditing || disabled}
      isRequired
      isInvalid={!!error}
      validationBehavior="aria"
      className="flex flex-col w-full"
    >
      <div className="relative">
        <Input
          placeholder=" "
          autoCapitalize="none"
          data-testid="instance-code"
          className={fieldBoxClasses({ invalid: !!error, hasEnd: true })}
        />
        <FieldLabel required invalid={!!error}>
          {t('v2.form.code.label')}
        </FieldLabel>
        <div className="absolute right-1 top-1/2 -translate-y-1/2">
          {isEditing ? (
            <IconButton
              type="button"
              onClick={onConfirmClick}
              aria-label={t('v2.ui.button.confirm')}
              disabled={disabled}
              data-testid="instance-code-confirm"
            >
              <Icon type="confirm" />
            </IconButton>
          ) : (
            <IconButton
              type="button"
              onClick={onEditClick}
              aria-label={t('v2.ui.button.edit')}
              disabled={disabled}
              data-testid="instance-code-edit"
            >
              <Icon type="edit" />
            </IconButton>
          )}
        </div>
      </div>
      <FieldHint
        error={error}
        helperText={isEditing ? (failed ? t('instance.fetchTenantsError') : t('v2.page.code.hint')) : undefined}
      />
      <Popover
        placement="bottom start"
        offset={4}
        maxHeight={240}
        className={twMerge('w-(--trigger-width) flex', popoverClasses)}
      >
        <ListBox<Option> data-testid="instance-code-list" className={twMerge(listBoxClasses, 'flex-1')}>
          {(option) => (
            <ListBoxItem
              id={option.id}
              textValue={option.name}
              data-testid={
                option.isCode ? 'instance-code-option-typed' : `instance-code-option-${option.instance_code}`
              }
              className={listBoxItemClasses}
            >
              {option.isCode ? (
                <>
                  {t('instance.autocompleteHint')}
                  <kbd className="ml-1 rounded bg-neutral px-1 text-foreground">{option.name}</kbd>
                </>
              ) : (
                option.name
              )}
            </ListBoxItem>
          )}
        </ListBox>
      </Popover>
    </ComboBox>
  );
};

export default InstanceCodeField;
