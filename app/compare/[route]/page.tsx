import CompareDashboard from '../../components/CompareDashboard';
export default async function CompareRoute({params}:{params:Promise<{route:string}>}) { const {route}=await params; const [origin,target]=route.split('-to-'); return <CompareDashboard initialOrigin={origin} initialTarget={target}/>; }

