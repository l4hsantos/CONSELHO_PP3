import React, { useCallback, useState } from "react";
import {View,Text,ScrollView,TouchableOpacity,StyleSheet,ActivityIndicator,} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  useFocusEffect,
  useNavigation,
  useRoute,
} from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../theme/colors";
import { API_URL } from "../../config/api";
import { useAuth } from "../../context/AuthContext";

function corDaMedia(media) {
  if (media == null) return "#6B7280";
  return Number(media) < 6 ? "#D9534F" : "#238636";
}

export default function AlunoDesempenhoScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { auth } = useAuth();
  const insets = useSafeAreaInsets();

  const { alunoId, turmaId, disciplinaId } = route.params || {};
  const ehAluno = auth?.perfil === "aluno";

  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const carregar = useCallback(async () => {
    try {
      setCarregando(true);
      setErro("");

      const urlDesempenho = ehAluno
        ? `${API_URL}/alunos/minhas-disciplinas/${encodeURIComponent(
            disciplinaId,
          )}/desempenho`
        : `${API_URL}/professores/alunos/${encodeURIComponent(
            alunoId,
          )}/desempenho?turma_id=${encodeURIComponent(
            turmaId,
          )}&disciplina_id=${encodeURIComponent(disciplinaId)}`;

      const resposta = await fetch(urlDesempenho, {
        headers: {
          Authorization: `Bearer ${auth?.token}`,
          "Content-Type": "application/json",
        },
      });

      const texto = await resposta.text();
      let json = {};

      try {
        json = texto ? JSON.parse(texto) : {};
      } catch {
        throw new Error(
          `A API respondeu em formato inesperado (HTTP ${resposta.status}).`,
        );
      }

      if (!resposta.ok) {
        throw new Error(json.erro || "Não foi possível carregar o desempenho.");
      }

      setDados(json);
    } catch (e) {
      setErro(e.message || "Não foi possível carregar o desempenho.");
    } finally {
      setCarregando(false);
    }
  }, [
    ehAluno,
    alunoId,
    turmaId,
    disciplinaId,
    auth?.token,
  ]);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar]),
  );

  if (carregando) {
    return (
      <View style={styles.centralizado}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.carregando}>Carregando...</Text>
      </View>
    );
  }

  if (erro || !dados) {
    return (
      <View style={styles.centralizado}>
        <Ionicons name="alert-circle-outline" size={48} color="#D9534F" />
        <Text style={styles.textoErro}>
          {erro || "Não foi possível carregar o desempenho."}
        </Text>

        <TouchableOpacity style={styles.botao} onPress={carregar}>
          <Text style={styles.textoBotao}>Tentar novamente</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.botaoSecundario}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.textoBotaoSecundario}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { aluno, disciplina, bimestres = [], frequencia } = dados;
  const abaixo = frequencia?.situacao === "ABAIXO_DO_MINIMO";

  let textoSituacao = "Dentro do mínimo";
  if (frequencia?.situacao === "SEM_REGISTROS") {
    textoSituacao = "Sem aulas registradas";
  } else if (abaixo) {
    textoSituacao = "Abaixo do mínimo de 75%";
  }

  const titulo = ehAluno
    ? disciplina?.nome || "Desempenho da disciplina"
    : aluno?.nome_completo || "Desempenho do aluno";

  const subtitulo = ehAluno
    ? disciplina
      ? `${disciplina.turma_ano}º Ano ${disciplina.turma_letra}`
      : ""
    : aluno?.matricula
      ? `Matrícula: ${aluno.matricula}`
      : "";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.conteudo,
        { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 40 },
      ]}
    >
      <TouchableOpacity
        style={styles.botaoVoltar}
        onPress={() => navigation.goBack()}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <Ionicons name="arrow-back" size={26} color={colors.primary} />
        <Text style={styles.textoVoltar}>Voltar</Text>
      </TouchableOpacity>

      <View style={styles.cabecalho}>
        <View style={styles.avatar}>
          <Ionicons
            name={ehAluno ? "book-outline" : "person"}
            size={34}
            color={colors.primary}
          />
        </View>

        <Text style={styles.titulo}>{titulo}</Text>

        {subtitulo ? <Text style={styles.subtitulo}>{subtitulo}</Text> : null}
      </View>

      <View style={[styles.card, abaixo && styles.cardAlerta]}>
        <Text style={styles.nomeCard}>Frequência</Text>

        <Text style={[styles.destaque, abaixo && styles.destaqueAlerta]}>
          {frequencia?.percentual == null
            ? "—"
            : `${frequencia.percentual}%`}
        </Text>

        <Text style={styles.detalhe}>
          Aulas: {frequencia?.total_aulas ?? 0} | Presenças:{" "}
          {frequencia?.presencas ?? 0} | Faltas: {frequencia?.faltas ?? 0}
        </Text>

        <Text style={[styles.situacao, abaixo && styles.destaqueAlerta]}>
          {textoSituacao}
        </Text>
      </View>

      <Text style={styles.secao}>Notas por bimestre</Text>

      {bimestres.length === 0 ? (
        <Text style={styles.vazio}>
          Ainda não há avaliações para esta disciplina.
        </Text>
      ) : (
        bimestres.map((bimestre) => (
          <View key={String(bimestre.bimestre)} style={styles.card}>
            <View style={styles.linhaTitulo}>
              <Text style={styles.nomeCard}>
                {bimestre.bimestre === 0
                  ? "Bimestre não informado"
                  : `${bimestre.bimestre}º Bimestre`}
              </Text>

              <Text
                style={[
                  styles.media,
                  { color: corDaMedia(bimestre.media) },
                ]}
              >
                Média:{" "}
                {bimestre.media == null
                  ? "—"
                  : Number(bimestre.media).toFixed(1)}
              </Text>
            </View>

            {(bimestre.avaliacoes || []).map((avaliacao) => (
              <View
                key={String(avaliacao.avaliacao_id)}
                style={styles.itemAvaliacao}
              >
                <View style={styles.infoAvaliacao}>
                  <Text style={styles.tituloAvaliacao}>
                    {avaliacao.titulo}
                  </Text>
                  <Text style={styles.detalhe}>{avaliacao.tipo}</Text>
                </View>

                <Text style={styles.nota}>
                  {avaliacao.nota == null
                    ? "—"
                    : `${avaliacao.nota} / ${avaliacao.valor_maximo}`}
                </Text>
              </View>
            ))}
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  conteudo: {
    padding: 20,
  },
  centralizado: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
    padding: 24,
  },
  carregando: {
    marginTop: 10,
    color: colors.text,
  },
  textoErro: {
    color: colors.text,
    textAlign: "center",
    marginVertical: 12,
    fontSize: 15,
  },
  botao: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 4,
  },
  textoBotao: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  botaoSecundario: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    marginTop: 6,
  },
  textoBotaoSecundario: {
    color: colors.primary,
    fontWeight: "bold",
  },
  botaoVoltar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 16,
  },
  textoVoltar: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: "600",
  },
  cabecalho: {
    alignItems: "center",
    marginBottom: 20,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#E8F0FA",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  titulo: {
    fontSize: 22,
    fontWeight: "bold",
    color: colors.primary,
    textAlign: "center",
  },
  subtitulo: {
    fontSize: 14,
    color: colors.text,
    marginTop: 4,
  },
  secao: {
    fontSize: 18,
    fontWeight: "bold",
    color: colors.primary,
    marginTop: 8,
    marginBottom: 10,
  },
  card: {
    backgroundColor: colors.card || "#FFFFFF",
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 2,
  },
  cardAlerta: {
    borderWidth: 1,
    borderColor: "#D9534F",
  },
  nomeCard: {
    fontSize: 16,
    fontWeight: "bold",
    color: colors.text,
  },
  destaque: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#238636",
    marginVertical: 6,
  },
  destaqueAlerta: {
    color: "#D9534F",
  },
  situacao: {
    marginTop: 6,
    fontWeight: "bold",
    color: "#238636",
  },
  detalhe: {
    fontSize: 13,
    color: colors.text,
    marginTop: 4,
  },
  linhaTitulo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  media: {
    fontWeight: "bold",
    fontSize: 16,
  },
  itemAvaliacao: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    marginTop: 10,
    paddingTop: 10,
  },
  infoAvaliacao: {
    flex: 1,
    marginRight: 8,
  },
  tituloAvaliacao: {
    color: colors.text,
    fontWeight: "600",
  },
  nota: {
    color: colors.primary,
    fontWeight: "bold",
  },
  vazio: {
    textAlign: "center",
    color: colors.text,
    marginTop: 12,
  },
});