import React, { useEffect, useState } from 'react';
import {
  Building2,
  Edit3,
  Layers,
  Plus,
  Power,
  Shield,
  Sparkles,
} from 'lucide-react';
import {
  createOrganization,
  subscribeOrganizations,
  updateOrganization,
} from '../services/organizationService';
import {
  createService,
  seedStarterOrganizationsAndServices,
  subscribeServices,
  updateService,
} from '../services/serviceManagementService';
import {
  subscribeAdminProfiles,
  toggleAdminActive,
  upsertAdminProfile,
} from '../services/adminService';
import {
  AdminProfile,
  Organization,
  OrganizationType,
  QueueService,
} from '../types/queue';
import { getReadableErrorMessage } from '../lib/firestoreError';
import { FIELD_LIMITS, getOrgTypeLabel } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';

export const AdminServiceManagementPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [services, setServices] = useState<QueueService[]>([]);
  const [admins, setAdmins] = useState<AdminProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // Organization Form State
  const [editingOrgId, setEditingOrgId] = useState<string | null>(null);
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState<OrganizationType>('clinic');
  const [orgLocation, setOrgLocation] = useState('');
  const [orgDesc, setOrgDesc] = useState('');
  const [savingOrg, setSavingOrg] = useState(false);

  // Service Form State
  const [editingSvcId, setEditingSvcId] = useState<string | null>(null);
  const [svcOrgId, setSvcOrgId] = useState('');
  const [svcName, setSvcName] = useState('');
  const [svcDesc, setSvcDesc] = useState('');
  const [svcPrefix, setSvcPrefix] = useState('Q');
  const [svcMinutes, setSvcMinutes] = useState(10);
  const [savingSvc, setSavingSvc] = useState(false);

  // Admin Access Form State
  const [adminUid, setAdminUid] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminDisplayName, setAdminDisplayName] = useState('');
  const [adminRole, setAdminRole] = useState<'admin' | 'superadmin'>('admin');
  const [savingAdmin, setSavingAdmin] = useState(false);

  useEffect(() => {
    const unsubOrgs = subscribeOrganizations((list) => {
      setOrganizations(list);
      setSvcOrgId((prev) => prev || (list[0]?.id ?? ''));
      setLoading(false);
    });
    const unsubSvcs = subscribeServices(setServices);
    const unsubAdmins = subscribeAdminProfiles(setAdmins);
    return () => {
      unsubOrgs();
      unsubSvcs();
      unsubAdmins();
    };
  }, []);

  const resetOrgForm = () => {
    setEditingOrgId(null);
    setOrgName('');
    setOrgType('clinic');
    setOrgLocation('');
    setOrgDesc('');
  };

  const resetSvcForm = () => {
    setEditingSvcId(null);
    setSvcName('');
    setSvcDesc('');
    setSvcPrefix('Q');
    setSvcMinutes(10);
  };

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (orgName.trim().length < FIELD_LIMITS.ORG_NAME_MIN) {
      showToast('Organization name must be at least 2 characters.', 'error');
      return;
    }
    if (orgLocation.trim().length < FIELD_LIMITS.ORG_LOCATION_MIN) {
      showToast('Location must be at least 2 characters.', 'error');
      return;
    }

    setSavingOrg(true);
    try {
      if (editingOrgId) {
        await updateOrganization(editingOrgId, {
          name: orgName,
          type: orgType,
          location: orgLocation,
          description: orgDesc,
        });
        showToast('Organization updated.', 'success');
      } else {
        const newId = await createOrganization({
          name: orgName,
          type: orgType,
          location: orgLocation,
          description: orgDesc,
        });
        setSvcOrgId(newId);
        showToast('Organization created.', 'success');
      }
      resetOrgForm();
    } catch (err) {
      showToast(getReadableErrorMessage(err, 'Failed to save organization.'), 'error');
    } finally {
      setSavingOrg(false);
    }
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (svcName.trim().length < FIELD_LIMITS.SERVICE_NAME_MIN) {
      showToast('Service name must be at least 2 characters.', 'error');
      return;
    }
    const cleanPrefix = svcPrefix.trim().toUpperCase().replace(/[^A-Z]/g, '');
    if (!FIELD_LIMITS.TOKEN_PREFIX_REGEX.test(cleanPrefix)) {
      showToast('Token prefix must be 1–4 uppercase letters (e.g., Q, REG, LAB).', 'error');
      return;
    }

    setSavingSvc(true);
    try {
      if (editingSvcId) {
        await updateService(editingSvcId, {
          name: svcName,
          description: svcDesc,
          tokenPrefix: cleanPrefix,
          estimatedMinutesPerCustomer: Number(svcMinutes) || 10,
        });
        showToast('Service updated.', 'success');
      } else {
        const parentOrg = organizations.find((o) => o.id === svcOrgId);
        if (!parentOrg) {
          showToast('Please select or create an organization first.', 'error');
          setSavingSvc(false);
          return;
        }
        await createService({
          organization: parentOrg,
          name: svcName,
          description: svcDesc,
          tokenPrefix: cleanPrefix,
          estimatedMinutesPerCustomer: Number(svcMinutes) || 10,
        });
        showToast('Service counter created.', 'success');
      }
      resetSvcForm();
    } catch (err) {
      showToast(getReadableErrorMessage(err, 'Failed to save service.'), 'error');
    } finally {
      setSavingSvc(false);
    }
  };

  const handleToggleServiceActive = async (svc: QueueService) => {
    try {
      await updateService(svc.id, { isActive: !svc.isActive });
      showToast(
        `${svc.name} is now ${!svc.isActive ? 'Open' : 'Closed'} for new customers.`,
        'info'
      );
    } catch (err) {
      showToast(getReadableErrorMessage(err, 'Failed to update service status.'), 'error');
    }
  };

  const handleSeedStarterData = async () => {
    setSeeding(true);
    try {
      await seedStarterOrganizationsAndServices();
      showToast('Starter organizations and services saved to Firestore.', 'success');
    } catch (err) {
      showToast(getReadableErrorMessage(err, 'Failed to create starter services.'), 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAdmin(true);
    try {
      await upsertAdminProfile({
        uid: adminUid,
        email: adminEmail,
        displayName: adminDisplayName,
        role: adminRole,
      });
      showToast('Administrator profile saved.', 'success');
      setAdminUid('');
      setAdminEmail('');
      setAdminDisplayName('');
    } catch (err) {
      showToast(getReadableErrorMessage(err, 'Failed to save administrator.'), 'error');
    } finally {
      setSavingAdmin(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading organizations and services..." />;
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#172C26]">Service Management</h1>
          <p className="text-sm text-[#6B7771] mt-1">
            Add, edit, activate, or deactivate organizations and service queues.
          </p>
        </div>

        {organizations.length === 0 && (
          <button
            type="button"
            onClick={handleSeedStarterData}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#E97828] rounded-lg hover:bg-[#C95D20] transition-colors cursor-pointer disabled:opacity-60 shadow-xs"
          >
            <Sparkles className="w-4 h-4" />
            {seeding ? 'Creating Starter Counters...' : 'Load Starter Organizations & Services'}
          </button>
        )}
      </div>

      {/* Forms Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Organization Form */}
        <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#172C26] inline-flex items-center gap-2">
              <span className="w-7 h-7 rounded-md bg-[#EAF2E9] text-[#174D3A] inline-flex items-center justify-center">
                <Building2 className="w-4 h-4" />
              </span>
              {editingOrgId ? 'Edit Organization' : 'Add Organization'}
            </h2>
            {editingOrgId && (
              <button
                type="button"
                onClick={resetOrgForm}
                className="text-xs font-semibold text-[#6B7771] hover:text-[#172C26] cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSaveOrg} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#172C26] mb-1">
                Organization Name *
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 text-sm text-[#172C26] border border-[#E8E8DF] rounded-lg focus:outline-none focus:border-[#174D3A]"
                placeholder="e.g. Civic General Clinic"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                maxLength={FIELD_LIMITS.ORG_NAME_MAX}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#172C26] mb-1">
                  Sector Type
                </label>
                <select
                  className="w-full px-3 py-2 text-sm text-[#172C26] border border-[#E8E8DF] rounded-lg bg-white focus:outline-none focus:border-[#174D3A]"
                  value={orgType}
                  onChange={(e) => setOrgType(e.target.value as OrganizationType)}
                >
                  <option value="clinic">Clinic</option>
                  <option value="university">University</option>
                  <option value="bank">Bank</option>
                  <option value="office">Office</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172C26] mb-1">
                  Location / Branch *
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 text-sm text-[#172C26] border border-[#E8E8DF] rounded-lg focus:outline-none focus:border-[#174D3A]"
                  placeholder="e.g. Main Building, Floor 1"
                  value={orgLocation}
                  onChange={(e) => setOrgLocation(e.target.value)}
                  maxLength={FIELD_LIMITS.ORG_LOCATION_MAX}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172C26] mb-1">
                Description
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 text-sm text-[#172C26] border border-[#E8E8DF] rounded-lg focus:outline-none focus:border-[#174D3A]"
                placeholder="Brief summary of services offered"
                value={orgDesc}
                onChange={(e) => setOrgDesc(e.target.value)}
                maxLength={FIELD_LIMITS.ORG_DESC_MAX}
              />
            </div>

            <button
              type="submit"
              disabled={savingOrg}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#174D3A] rounded-lg hover:bg-[#123B2E] transition-colors cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {savingOrg
                ? 'Saving...'
                : editingOrgId
                  ? 'Update Organization'
                  : 'Create Organization'}
            </button>
          </form>
        </div>

        {/* Service Form */}
        <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#172C26] inline-flex items-center gap-2">
              <span className="w-7 h-7 rounded-md bg-[#FFF0E1] text-[#C95D20] inline-flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </span>
              {editingSvcId ? 'Edit Service Counter' : 'Add Service Counter'}
            </h2>
            {editingSvcId && (
              <button
                type="button"
                onClick={resetSvcForm}
                className="text-xs font-semibold text-[#6B7771] hover:text-[#172C26] cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSaveService} className="space-y-3.5">
            {!editingSvcId && (
              <div>
                <label className="block text-xs font-semibold text-[#172C26] mb-1">
                  Organization *
                </label>
                <select
                  className="w-full px-3 py-2 text-sm text-[#172C26] border border-[#E8E8DF] rounded-lg bg-white focus:outline-none focus:border-[#174D3A]"
                  value={svcOrgId}
                  onChange={(e) => setSvcOrgId(e.target.value)}
                  disabled={organizations.length === 0}
                >
                  {organizations.length === 0 ? (
                    <option value="">Create an organization first</option>
                  ) : (
                    organizations.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name} ({getOrgTypeLabel(o.type)})
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#172C26] mb-1">
                Service Name *
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 text-sm text-[#172C26] border border-[#E8E8DF] rounded-lg focus:outline-none focus:border-[#174D3A]"
                placeholder="e.g. General Consultation"
                value={svcName}
                onChange={(e) => setSvcName(e.target.value)}
                maxLength={FIELD_LIMITS.SERVICE_NAME_MAX}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#172C26] mb-1">
                  Token Prefix (1–4 letters)
                </label>
                <input
                  type="text"
                  className="w-full px-3 py-2 text-sm font-mono uppercase text-[#172C26] border border-[#E8E8DF] rounded-lg focus:outline-none focus:border-[#174D3A]"
                  value={svcPrefix}
                  onChange={(e) =>
                    setSvcPrefix(e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4))
                  }
                  maxLength={4}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#172C26] mb-1">
                  Est. Minutes / Customer
                </label>
                <input
                  type="number"
                  min={1}
                  max={240}
                  className="w-full px-3 py-2 text-sm tabular-nums text-[#172C26] border border-[#E8E8DF] rounded-lg focus:outline-none focus:border-[#174D3A]"
                  value={svcMinutes}
                  onChange={(e) => setSvcMinutes(Number(e.target.value))}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#172C26] mb-1">
                Description
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 text-sm text-[#172C26] border border-[#E8E8DF] rounded-lg focus:outline-none focus:border-[#174D3A]"
                placeholder="What this counter handles"
                value={svcDesc}
                onChange={(e) => setSvcDesc(e.target.value)}
                maxLength={FIELD_LIMITS.SERVICE_DESC_MAX}
              />
            </div>

            <button
              type="submit"
              disabled={savingSvc || (!editingSvcId && organizations.length === 0)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#E97828] rounded-lg hover:bg-[#C95D20] transition-colors cursor-pointer disabled:opacity-60 shadow-xs"
            >
              <Plus className="w-4 h-4" />
              {savingSvc ? 'Saving...' : editingSvcId ? 'Update Service' : 'Create Service'}
            </button>
          </form>
        </div>
      </div>

      {/* Services Table */}
      <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E8E8DF]">
          <h2 className="text-base font-semibold text-[#172C26]">
            Configured Services ({services.length})
          </h2>
        </div>

        {services.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#6B7771]">
            No services created yet. Use the form above or click &ldquo;Load Starter Organizations
            &amp; Services&rdquo;.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F4ED] border-b border-[#E8E8DF] text-xs font-semibold text-[#6B7771]">
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Organization</th>
                  <th className="py-3 px-4">Prefix</th>
                  <th className="py-3 px-4">Est. Min</th>
                  <th className="py-3 px-4">Queue State</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E8DF]">
                {services.map((svc) => (
                  <tr key={svc.id} className="hover:bg-[#F7F4ED]/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#172C26]">{svc.name}</div>
                      <div className="text-xs text-[#6B7771]">{svc.description}</div>
                    </td>
                    <td className="py-3.5 px-4 text-[#6B7771]">{svc.organizationName}</td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-[#174D3A]">
                      {svc.tokenPrefix}-001
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-[#172C26]">
                      {svc.estimatedMinutesPerCustomer}m
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-md text-xs font-semibold border ${
                          svc.isActive
                            ? 'bg-[#EAF2E9] text-[#174D3A] border-[#39745A]/30'
                            : 'bg-[#FFF0E1] text-[#C95D20] border-[#E97828]/30'
                        }`}
                      >
                        {svc.isActive ? 'Open' : 'Closed'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSvcId(svc.id);
                            setSvcName(svc.name);
                            setSvcDesc(svc.description);
                            setSvcPrefix(svc.tokenPrefix);
                            setSvcMinutes(svc.estimatedMinutesPerCustomer);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#174D3A] bg-white border border-[#E8E8DF] rounded-md hover:bg-[#EAF2E9] transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleServiceActive(svc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#172C26] bg-white border border-[#E8E8DF] rounded-md hover:bg-[#F7F4ED] transition-colors cursor-pointer"
                        >
                          <Power className="w-3.5 h-3.5" />
                          {svc.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Organizations List */}
      <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E8E8DF]">
          <h2 className="text-base font-semibold text-[#172C26]">
            Organizations ({organizations.length})
          </h2>
        </div>

        {organizations.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#6B7771]">
            No organizations created yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F4ED] border-b border-[#E8E8DF] text-xs font-semibold text-[#6B7771]">
                  <th className="py-3 px-4">Organization</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E8DF]">
                {organizations.map((org) => (
                  <tr key={org.id} className="hover:bg-[#F7F4ED]/60 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-[#172C26]">{org.name}</td>
                    <td className="py-3.5 px-4 text-[#6B7771]">{getOrgTypeLabel(org.type)}</td>
                    <td className="py-3.5 px-4 text-[#6B7771]">{org.location}</td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingOrgId(org.id);
                          setOrgName(org.name);
                          setOrgType(org.type);
                          setOrgLocation(org.location);
                          setOrgDesc(org.description);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#174D3A] bg-white border border-[#E8E8DF] rounded-md hover:bg-[#EAF2E9] transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Authorized Administrators Management */}
      <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-[#172C26] inline-flex items-center gap-2">
            <span className="w-7 h-7 rounded-md bg-[#EAF2E9] text-[#174D3A] inline-flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </span>
            Authorized Administrators ({admins.length})
          </h2>
          <p className="text-xs text-[#6B7771] mt-1">
            Grant or revoke staff access using their Firebase Authentication UID.
          </p>
        </div>

        <form onSubmit={handleAddAdmin} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-xs font-semibold text-[#172C26] mb-1">
              Firebase Auth UID *
            </label>
            <input
              type="text"
              className="w-full px-3 py-2 text-sm font-mono text-[#172C26] border border-[#E8E8DF] rounded-lg focus:outline-none focus:border-[#174D3A]"
              placeholder="e.g. Xk92mP..."
              value={adminUid}
              onChange={(e) => setAdminUid(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172C26] mb-1">Email *</label>
            <input
              type="email"
              className="w-full px-3 py-2 text-sm text-[#172C26] border border-[#E8E8DF] rounded-lg focus:outline-none focus:border-[#174D3A]"
              placeholder="staff@org.com"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172C26] mb-1">
              Display Name *
            </label>
            <input
              type="text"
              className="w-full px-3 py-2 text-sm text-[#172C26] border border-[#E8E8DF] rounded-lg focus:outline-none focus:border-[#174D3A]"
              placeholder="Counter Staff"
              value={adminDisplayName}
              onChange={(e) => setAdminDisplayName(e.target.value)}
              required
            />
          </div>
          <div className="flex gap-2">
            <select
              className="px-3 py-2 text-sm text-[#172C26] border border-[#E8E8DF] rounded-lg bg-white focus:outline-none focus:border-[#174D3A]"
              value={adminRole}
              onChange={(e) => setAdminRole(e.target.value as 'admin' | 'superadmin')}
            >
              <option value="admin">Admin</option>
              <option value="superadmin">Superadmin</option>
            </select>
            <button
              type="submit"
              disabled={savingAdmin}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#174D3A] rounded-lg hover:bg-[#123B2E] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {savingAdmin ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>

        {admins.length > 0 && (
          <div className="overflow-x-auto border-t border-[#E8E8DF] pt-3">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="text-xs font-semibold text-[#6B7771] border-b border-[#E8E8DF]">
                  <th className="py-2.5 px-3">Name</th>
                  <th className="py-2.5 px-3">Email</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E8DF]">
                {admins.map((adm) => (
                  <tr key={adm.uid} className="hover:bg-[#F7F4ED]/60 transition-colors">
                    <td className="py-2.5 px-3 font-medium text-[#172C26]">{adm.displayName}</td>
                    <td className="py-2.5 px-3 text-[#6B7771]">{adm.email}</td>
                    <td className="py-2.5 px-3 capitalize text-[#6B7771]">{adm.role}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-md text-xs font-semibold border ${
                          adm.isActive
                            ? 'bg-[#EAF2E9] text-[#174D3A] border-[#39745A]/30'
                            : 'bg-[#FFF0E1] text-[#C95D20] border-[#E97828]/30'
                        }`}
                      >
                        {adm.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {adm.uid !== user?.uid && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await toggleAdminActive(adm.uid, !adm.isActive);
                              showToast('Administrator status updated.', 'info');
                            } catch (err) {
                              showToast(
                                getReadableErrorMessage(err, 'Failed to update administrator.'),
                                'error'
                              );
                            }
                          }}
                          className="px-2.5 py-1 text-xs font-semibold text-[#172C26] bg-white border border-[#E8E8DF] rounded-md hover:bg-[#F7F4ED] transition-colors cursor-pointer"
                        >
                          {adm.isActive ? 'Revoke' : 'Restore'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
