import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { LoadState, errorMessage, useResource } from '../../app/live/resource';
import { apiRequest, ApiClientError } from '../../services/api/apiClient';
import { CustomFieldsFormSection } from '../../shared/ui/CustomFieldsFormSection';
import { Company, Contact, CustomField } from '../../types';

export type CustomerKind = 'contacts' | 'companies';
type Customer = (Contact | Company) & { version: number };

function CustomerForm({
  kind,
  record,
  company,
  fields = [],
}: {
  kind: CustomerKind;
  record?: Customer;
  company?: Company;
  fields?: CustomField[];
}) {
  const { search } = useLocation();
  const navigate = useNavigate();
  const entity = kind === 'contacts' ? 'contact' : 'company';
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [custom, setCustom] = useState<Record<string, unknown>>({});
  const listUrl =
    '/' +
    kind +
    (company ? '?companyId=' + encodeURIComponent(company.id) : search);
  const recordUrl = '/' + kind + '/' + record?.id;
  const existingCompany = record && 'industry' in record ? record : undefined;
  const existingContact =
    record && 'companyName' in record ? record : undefined;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const input = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    setFailure('');
    setFieldErrors({});
    try {
      const { data } = await apiRequest<Customer>(
        record ? recordUrl : '/' + kind,
        {
          method: record ? 'PATCH' : 'POST',
          body: record
            ? { ...input, version: record.version }
            : { ...input, companyId: company?.id, customFields: custom },
        },
      );
      navigate(
        '/' +
          kind +
          '/' +
          data.id +
          (company ? '?companyId=' + encodeURIComponent(company.id) : search),
        { replace: true },
      );
    } catch (error) {
      setFailure(errorMessage(error));
      if (error instanceof ApiClientError) setFieldErrors(error.fieldErrors);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="heading">
        <h1>
          {record ? 'Edit' : 'Create'} {entity}
        </h1>
        <Link to={record ? recordUrl + search : listUrl}>Cancel</Link>
      </div>
      <form className="panel editor" onSubmit={save}>
        <fieldset disabled={pending}>
          <label>
            {entity === 'contact' ? 'Full name' : 'Company name'}
            <input
              name="name"
              defaultValue={record?.name}
              required
              maxLength={entity === 'contact' ? 160 : 191}
            />
          </label>
          {(entity === 'contact' || !record) && (
            <div className="form-grid">
              <label>
                Phone
                <input
                  type="tel"
                  name="phone"
                  defaultValue={record?.phone}
                  maxLength={32}
                />
              </label>
              <label>
                Email
                <input
                  type="email"
                  name="email"
                  defaultValue={record?.email}
                  maxLength={191}
                />
              </label>
            </div>
          )}
          {entity === 'contact' ? (
            <>
              <p className="subtle">
                Provide a phone number or an email address.
              </p>
              {company || existingContact?.companyId ? (
                <p>Company · {company?.name || existingContact?.companyName}</p>
              ) : (
                <label>
                  Company name
                  <input
                    name="companyName"
                    defaultValue={existingContact?.companyName}
                    maxLength={191}
                  />
                </label>
              )}
              <label>
                Job title
                <input
                  name="designation"
                  defaultValue={existingContact?.designation}
                  maxLength={120}
                />
              </label>
            </>
          ) : (
            <div className="form-grid">
              <label>
                Industry
                <input
                  name="industry"
                  defaultValue={existingCompany?.industry}
                  maxLength={120}
                />
              </label>
              <label>
                Website
                <input
                  name="website"
                  defaultValue={existingCompany?.website}
                  maxLength={255}
                />
              </label>
              <label>
                Address
                <input
                  name="address"
                  defaultValue={existingCompany?.address}
                  maxLength={255}
                />
              </label>
            </div>
          )}
          {!record && (
            <CustomFieldsFormSection
              entityType={entity}
              fields={fields}
              values={custom}
              onChange={(name, value) =>
                setCustom((previous) => ({ ...previous, [name]: value }))
              }
              errors={fieldErrors}
            />
          )}
          {failure && (
            <p className="problem" role="alert">
              {failure}
            </p>
          )}
          <button className="primary">
            {pending ? 'Saving…' : 'Save ' + entity}
          </button>
        </fieldset>
      </form>
    </>
  );
}

function CreateCustomer({
  kind,
  company,
}: {
  kind: CustomerKind;
  company?: Company;
}) {
  const { result, error } = useResource<CustomField[]>(
    '/custom-fields?entityType=' +
      (kind === 'contacts' ? 'contact' : 'company'),
  );
  if (!result) return <LoadState error={error} />;
  return <CustomerForm kind={kind} company={company} fields={result.data} />;
}

function CreateCompanyContact({ companyId }: { companyId: string }) {
  const { result, error } = useResource<Company>(
    '/companies/' + encodeURIComponent(companyId),
  );
  if (!result) return <LoadState error={error} />;
  return <CreateCustomer kind="contacts" company={result.data} />;
}

function EditCustomer({ kind, id }: { kind: CustomerKind; id: string }) {
  const { result, error } = useResource<Customer>(
    '/' + kind + '/' + encodeURIComponent(id),
  );
  if (!result) return <LoadState error={error} />;
  return <CustomerForm kind={kind} record={result.data} />;
}

export function CustomerEditor({ kind }: { kind: CustomerKind }) {
  const { id } = useParams();
  const { search } = useLocation();
  const companyId = new URLSearchParams(search).get('companyId');
  if (id) return <EditCustomer kind={kind} id={id} />;
  if (kind === 'contacts' && companyId)
    return <CreateCompanyContact companyId={companyId} />;
  return <CreateCustomer kind={kind} />;
}
