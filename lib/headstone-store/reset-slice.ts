import type { StateCreator } from 'zustand';
import type { HeadstoneState } from '#/lib/headstone-store.types';

type ResetSlice = Pick<HeadstoneState, 'resetDesign'>;

export const createResetSlice: StateCreator<
  HeadstoneState,
  [],
  [],
  ResetSlice
> = (set) => ({
  resetDesign: ({ preserveSetupAndProject } = {}) => {
    // Clear editable design data but preserve product-specific defaults when available.
    set((s) => {
      const catalog = s.catalog;
      const productType = catalog?.product?.type;
      const defaultVisibility = {
        showBase:
          productType === 'headstone' ||
          productType === 'mini-headstone' ||
          productType === 'monument' ||
          productType === 'full-monument' ||
          productType === 'urn',
        showLedger: productType === 'full-monument',
        showKerbset: productType === 'full-monument',
      };
      return {
        inscriptions: [],
        selectedAdditions: [],
        selectedMotifs: [],
        selectedEmblems: [],
        selectedImages: [],
        motifOffsets: {},
        motifRefs: {},
        additionOffsets: {},
        emblemOffsets: {},
        activeInscriptionText: '',
        inscriptionCost: 0,
        motifCost: 0,
        imageCost: 0,
        additionCost: 0,
        emblemCost: 0,
        selected: null,
        overviewRequest: 0,
        selectedInscriptionId: null,
        selectedAdditionId: null,
        selectedMotifId: null,
        selectedEmblemId: null,
        selectedImageId: null,
        templatePhotoSlot: null,
        cropCanvasData: null,
        activePanel: null,
        editingObject: 'headstone',
        showInscriptionColor: true,
        ...(!preserveSetupAndProject && {
          baseOption: 'none',
          baseLidFinish: 'black',
          currentProjectId: null,
          sourceDesignId: null,
          cemeterySelection: null,
          currentProjectTitle: null,
          ...defaultVisibility,
        }),
      };
    });
  },
});
