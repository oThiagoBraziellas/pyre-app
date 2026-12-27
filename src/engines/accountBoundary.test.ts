import { useStore } from '../state/store';
import * as db from '../state/db';

jest.mock('../state/db', () => ({
  getMeta: jest.fn(), setMeta: jest.fn(), countPending: jest.fn(),
  wipe: jest.fn(), loadAll: jest.fn(), newId: () => 'test',
}));

const account = {userId:'B',email:'b@example.org',token:'test',refreshedAt:1};
beforeEach(()=>{
  jest.resetAllMocks();
  useStore.setState(useStore.getInitialState(),true);
  useStore.getState().hydrateRemote([{collection:'profile',id:'me',data:{name:'Ana'},deleted:false}]);
  jest.mocked(db.getMeta).mockResolvedValue('A');
  jest.mocked(db.countPending).mockResolvedValue(0);
});
test('mantém dados locais ao entrar novamente na mesma conta',async()=>{
  await useStore.getState().signIn({...account,userId:'A'});
  expect(db.wipe).not.toHaveBeenCalled();
  expect(useStore.getState().data.profile.me.name).toBe('Ana');
});
test('sem pendências, a segunda conta não recebe o perfil anterior',async()=>{
  await useStore.getState().signIn(account);
  expect(useStore.getState().data.profile.me).toBeUndefined();
  expect(useStore.getState().onboarded).toBe(false);
  expect(useStore.getState().auth?.userId).toBe('B');
});
test('uma troca de conta não apaga pendências',async()=>{
  jest.mocked(db.countPending).mockResolvedValue(2);
  await expect(useStore.getState().signIn(account)).rejects.toThrow('pendentes');
  expect(db.wipe).not.toHaveBeenCalled();
  expect(useStore.getState().auth).toBeNull();
});
test('não associa registros sem dono a uma conta',async()=>{
  jest.mocked(db.getMeta).mockResolvedValue(null);
  jest.mocked(db.loadAll).mockResolvedValue([{collection:'profile',id:'me',data:{},deleted:false,updated_at:1}]);
  await expect(useStore.getState().signIn(account)).rejects.toThrow('sem conta');
  expect(db.setMeta).not.toHaveBeenCalled();
});
