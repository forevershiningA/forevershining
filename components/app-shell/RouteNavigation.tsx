import DesignerCatalogLoader from '#/components/designer/catalog/DesignerCatalogLoader';
import MobileHeader from '#/components/designer/navigation/MobileHeader';
import ConditionalNav from './ConditionalNav';

// Keep the editor store and navigation out of the homepage bundle.
export default function RouteNavigation() {
  return (
    <>
      <DesignerCatalogLoader />
      <MobileHeader />
      <ConditionalNav />
    </>
  );
}
