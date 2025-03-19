import Header from './Header';
import Footer from './Footer';

export type Props = {
  readonly children: any;
};

const Layout = ({ children }: Props) => {

  return <div className={'flex flex-col min-h-screen justify-between w-full'}>
    <Header />
    <main className={'flex flex-col min-h-full p-2 w-full mx-auto min-w-[640px]'}>
      {children}
    </main>
    <Footer />
  </div>;
};

export default Layout;
