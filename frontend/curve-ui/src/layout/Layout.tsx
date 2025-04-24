import Header from './Header';
import Footer from './Footer';

export type Props = {
  readonly children: any;
};

const Layout = ({ children }: Props) => {

  return <div className={'flex flex-col min-h-screen justify-between w-full max-w-[900px] mx-auto'}>
    <Header />
    <main className={'flex flex-col flex-grow p-2 w-full mx-auto min-w-[640px]'}>
      {children}
    </main>
    <Footer />
  </div>;
};

export default Layout;
