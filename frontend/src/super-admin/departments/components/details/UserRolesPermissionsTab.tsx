interface UserRolesPermissionsTabProps {
  role: string;
}

export function UserRolesPermissionsTab({ role }: UserRolesPermissionsTabProps) {
  const isAdmin = role.toLowerCase() === 'admin';

  const rows = [
    { mod: 'Devices', v: 'Yes', c: isAdmin ? 'Yes' : 'No', e: isAdmin ? 'Yes' : 'No', d: isAdmin ? 'Yes' : 'No' },
    { mod: 'Sites', v: 'Yes', c: isAdmin ? 'Yes' : 'No', e: isAdmin ? 'Yes' : 'No', d: 'No' },
    { mod: 'Energy Readings', v: 'Yes', c: 'No', e: 'No', d: 'No' },
    { mod: 'Reports', v: 'Yes', c: isAdmin ? 'Yes' : 'No', e: 'No', d: 'No' },
    { mod: 'Users', v: isAdmin ? 'Yes' : 'No', c: isAdmin ? 'Yes' : 'No', e: isAdmin ? 'Yes' : 'No', d: 'No' },
  ];

  return (
    <div className="space-y-5">
      <div className="pb-4 border-b border-ems-border flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold text-ems-muted">Assigned Role</div>
          <div className="text-sm font-semibold text-ems-text mt-1">{role}</div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-semibold text-ems-muted">Permissions</div>
        <div className="overflow-x-auto border border-ems-border rounded-md">
          <table className="w-full text-xs text-left">
            <thead className="bg-ems-bg/60 border-b border-ems-border text-ems-muted">
              <tr>
                <th className="px-3 py-2">Module</th>
                <th className="px-3 py-2">View</th>
                <th className="px-3 py-2">Create</th>
                <th className="px-3 py-2">Edit</th>
                <th className="px-3 py-2">Delete</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.mod} className="border-b border-ems-border last:border-0">
                  <td className="px-3 py-2 font-medium">{r.mod}</td>
                  <td className="px-3 py-2">{r.v}</td>
                  <td className="px-3 py-2">{r.c}</td>
                  <td className="px-3 py-2">{r.e}</td>
                  <td className="px-3 py-2">{r.d}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
