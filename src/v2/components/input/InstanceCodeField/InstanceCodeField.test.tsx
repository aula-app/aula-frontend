import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import InstanceCodeField from './InstanceCodeField';

const getTenantInstancesRequest = vi.fn();

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
vi.mock('@/services/requests-v2', () => ({ getTenantInstancesRequest: () => getTenantInstancesRequest() }));

const schools = [
  { instance_code: 'pau01', name: 'Paula Elementary' },
  { instance_code: 'ber01', name: 'Bertha Gymnasium' },
];

const Harness = ({ onChange, isEditing = true }: { onChange: (value: string) => void; isEditing?: boolean }) => {
  const [value, setValue] = useState('');
  return (
    <InstanceCodeField
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
      isEditing={isEditing}
      onEditClick={vi.fn()}
    />
  );
};

describe('InstanceCodeField', () => {
  beforeEach(() => {
    getTenantInstancesRequest.mockReset().mockResolvedValue(schools);
  });

  it('reports the code of a school picked by name', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await waitFor(() => expect(getTenantInstancesRequest).toHaveBeenCalled());

    await user.type(screen.getByTestId('instance-code'), 'paula');
    await user.click(await screen.findByTestId('instance-code-option-pau01'));

    expect(screen.getByTestId('instance-code')).toHaveValue('Paula Elementary');
    expect(onChange).toHaveBeenLastCalledWith('pau01');
  });

  it('offers the typed text as an instance code next to matching schools', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await waitFor(() => expect(getTenantInstancesRequest).toHaveBeenCalled());

    await user.type(screen.getByTestId('instance-code'), 'pau');

    expect(await screen.findByTestId('instance-code-option-pau01')).toBeInTheDocument();
    expect(screen.queryByTestId('instance-code-option-ber01')).not.toBeInTheDocument();
    await user.click(screen.getByTestId('instance-code-option-typed'));

    expect(screen.getByTestId('instance-code')).toHaveValue('pau');
    expect(onChange).toHaveBeenLastCalledWith('pau');
  });

  it('does not offer a school name as an instance code', async () => {
    const user = userEvent.setup();
    render(<Harness onChange={vi.fn()} />);
    await waitFor(() => expect(getTenantInstancesRequest).toHaveBeenCalled());

    await user.type(screen.getByTestId('instance-code'), 'Bertha Gymnasium');

    expect(await screen.findByTestId('instance-code-option-ber01')).toBeInTheDocument();
    expect(screen.queryByTestId('instance-code-option-typed')).not.toBeInTheDocument();
  });

  it('lists nothing until something is typed', async () => {
    const user = userEvent.setup();
    render(<Harness onChange={vi.fn()} />);
    await waitFor(() => expect(getTenantInstancesRequest).toHaveBeenCalled());

    await user.click(screen.getByTestId('instance-code'));
    await user.keyboard('{ArrowDown}');

    expect(screen.queryByTestId('instance-code-list')).not.toBeInTheDocument();
  });

  it('still accepts codes when the schools cannot be loaded', async () => {
    getTenantInstancesRequest.mockRejectedValue(new Error('offline'));
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    expect(await screen.findByText('instance.fetchTenantsError')).toBeInTheDocument();
    await user.type(screen.getByTestId('instance-code'), 'db000');
    expect(onChange).toHaveBeenLastCalledWith('db000');
  });

  it('is locked with an edit button once confirmed', async () => {
    render(<Harness onChange={vi.fn()} isEditing={false} />);

    await waitFor(() => expect(screen.getByTestId('instance-code')).toBeDisabled());
    expect(screen.getByTestId('instance-code-edit')).toBeEnabled();
  });
});
