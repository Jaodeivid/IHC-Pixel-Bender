import unittest
from servidor import evaluar

CASOS = [{"input": "8", "output": "YES"}, {"input": "2", "output": "NO"}]

class PruebasJuez(unittest.TestCase):
    def probar(self, lenguaje, codigo, esperado, limite=1000, casos=CASOS):
        resultado = evaluar({"lenguaje": lenguaje, "codigo": codigo, "casos": casos, "limite": limite})
        self.assertEqual(resultado["estado"], esperado, resultado)

    def test_python(self):
        self.probar("python", 'w=int(input()); print("YES" if w>2 and w%2==0 else "NO")', "accepted")

    def test_cpp(self):
        self.probar("cpp", '#include <iostream>\nint main(){int w;std::cin>>w;std::cout<<(w>2&&w%2==0?"YES":"NO");}', "accepted")

    def test_java(self):
        self.probar("java", 'import java.util.Scanner; public class Main { public static void main(String[] a){int w=new Scanner(System.in).nextInt();System.out.println(w>2&&w%2==0?"YES":"NO");}}', "accepted")

    def test_incorrecta(self):
        self.probar("python", 'print("YES")', "wrong_answer")

    def test_compilacion(self):
        self.probar("python", 'if', "compilation_error")

    def test_ejecucion(self):
        self.probar("python", '1/0', "runtime_error")

    def test_tiempo(self):
        self.probar("python", 'while True: pass', "time_limit", 250)

    def test_problema_nuevo(self):
        self.probar("python", 'a,b=map(int,input().split()); print(a+b)', "accepted", casos=[{"input":"2 4","output":"6"}])

if __name__ == "__main__":
    unittest.main()