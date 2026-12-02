import AdminDashboardContent from "@/components/modules/Dashboard/AdminDashboardContent";
import ErpDashboard from "@/components/modules/Admin/ErpReport/ErpDashboard";

export const dynamic = "force-dynamic";

const AdminDashboardPage = () => {
  return (
    <>
      <AdminDashboardContent />
      <div className="p-4 pt-0 md:p-8 md:pt-0">
        <ErpDashboard />
      </div>
    </>
  );
};

export default AdminDashboardPage;
